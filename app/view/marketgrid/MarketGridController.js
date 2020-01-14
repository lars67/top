/**
/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.marketgrid.MarketGridController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.marketgrid',
    requires: [
        'Ext.data.StoreManager',
        'Ext.util.TaskManager',
        'Ext.Action',
        'top.model.YahooSymbolsModel',
        'top.tools.DataSource',
        'top.view.marketgrid.IexSymbol',
        'top.view.marketgrid.StockSymbols'
    ],
    statics : {
        tabCounter:0,
    },
    mixins: {
        tabhelper : 'top.mixins.TabHelper'
    },
    config: {
        listen: {
            controller: {
                '*': {
                    dragOut: 'onDragOut',
                    ongetsnapshot: function(){
                        this.storeTab();
                    }
                }
            }
        }
    },
    iexInforms: {},
    cleared:true,
    tabsName:'gridtabs',
    /**
     * Called when the view is created
     */
    init: function() {
        var me = this;
        me.yahooDataReq = '';
        me.yahooTags = {};
        me.blinkType = me.blinkType || 1
        me.mapToYahoo = {
            15: 'currency',
            22: 'SecurityIdSource',
            48: 'SecurityId',
            55: 'Symbol',
            106: 'Issuer',
            107: 'Name'};
        Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields().forEach(function(fld){
            if (fld.yahoo){
                me.yahooDataReq += fld.yahoo;
                me.yahooTags[fld.name] = fld.yahoo;
            }
        });

        me.mixins.tabhelper.init(me);
        //if (this.view.symbols) {
        //    Ext.Function.defer(function () {
       //         me.startUpdates.call(me);
       //     }, 500);
       // }*/



        me.hasSecurity = function(rec){
            var canOpen = !!rec.data.security;
            /*if (!canOpen) {//not allow yahoo
                var symbolExchanges = CONTROLLER.fix.getSecurity(rec.data.Symbol);
                canOpen = symbolExchanges.length > 0;
            }*/
            return canOpen;
        }

        me.sourceTypeFix = Ext.create({
          xtype: 'menucheckitem',
          group: 'sourceType',
          iconCls: 'icon-fix',
          text: 'FIX',
          data: 'fix',
          handler: me.switchSourceType.bind(me)
        });

        me.sourceTypeIex = Ext.create({
          xtype: 'menucheckitem',
          group: 'sourceType',
          iconCls: 'icon-iex',
          text: 'IEX',
          data: 'iex',
          checked: true,
          handler: me.switchSourceType.bind(me)
        });

         var items = [
                Ext.create('Ext.Action', {
                    iconCls:'icon-intraday-chart',
                    text:STRINGS.get('intradayChart'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createWindow('top.view.intradaychart.IntradayChart', {symbol:me.contextViewRecord.data.Symbol, record:me.contextViewRecord.data, dynamic:true });
                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-history-chart',
                    text:STRINGS.get('historyChart'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createWindow('top.view.historychart.HistoryChart', {symbol:me.contextViewRecord.data.Symbol, record:me.contextViewRecord.data, dynamic:true });
                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-news',
                    text:STRINGS.get('news'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createWindow('top.view.news.News', {symbol:me.contextViewRecord.data.Symbol, dynamic:true, onlySymbolNews:true });
                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-order_depth',
                    text:STRINGS.get('depth'),
                    handler:function (widget, event) {
                       // if (me.hasSecurity(me.contextViewRecord)) {
                            WINDOWSMNG.createWindow('top.view.depth.depth', {record:me.contextViewRecord.data, dynamic:true });
                     //  }  else {
                        //    Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
                        //}

                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-order',
                    text:STRINGS.get('optionWindow'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createWindow('top.view.option.Option', {record:me.contextViewRecord.data, dynamic:true });
                    }
                }),

                '-',
                Ext.create('Ext.Action', {
                    iconCls:'icon-order',
                    text: STRINGS.get('staticOrder'),
                    handler:function (widget, event) {
                        //if (me.hasSecurity(me.contextViewRecord)) {
                            WINDOWSMNG.recreateOneWindow('top.view.order.staticOrderWin',
                                {
                                    record:me.contextViewRecord.data
                                });
                        //} else {
                         //   Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
                        //}
                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-order',
                    text:STRINGS.get('order'),
                    handler:function (widget, event) {
                            WINDOWSMNG.recreateOneWindow('top.view.order.orderWin',
                                {
                                    symbol: me.contextViewRecord.data.Symbol, record: me.contextViewRecord.data,
                                    priceColumnName: me.contextRecordColumnName
                                });

                          }
                })];
                if (SETTINGS.portfolioServer && me.contextViewRecord && !me.contextViewRecord.data.security) {
                    items.push(Ext.create('Ext.Action', {
                        iconCls:'icon-order',
                        text:STRINGS.get('trade'),
                        handler:function (widget, event) {

                                    WINDOWSMNG.recreateOneWindow('top.view.order.orderWin',
                                        {
                                            isTrade: true,
                                            isPS:true,
                                            symbol: me.contextViewRecord.data.Symbol, record: me.contextViewRecord.data,
                                            priceColumnName: me.contextRecordColumnName
                                        });


                        }
                    }))
                }


                items.push('-'),
                    items.push(Ext.create('Ext.Action', {
                    iconCls:'icon-remove-symbol',
                    text:STRINGS.get('removeSymbol'),
                    handler:function (widget, event) {
                        me.getView().down('grid').store.remove(me.contextViewRecord);
                        me.rebuildSymbols([me.contextViewRecord]);
                    }

                })),
                items.push( '-'),
                items.push(me.sourceTypeFix),
                items.push(me.sourceTypeIex)


        me.gridContextMenu = Ext.create('Ext.menu.Menu', {items:items})


       if ( me.lookupReference('lookupSymbol')) {
            me.lookupReference('lookupSymbol').getStore().useGroups = true;




            Ext.defer(function(){
              //  me.lookupReference('lookupSymbol').getStore().getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/');

                me.lookupReference('lookupSymbol').focus();
                if (me.view && me.view.up('window')){
                    me.view.up('window').on('activate', me.onWindowActivate, me);

                }
            }, 1000);
        }
      CONTROLLER.fix.on('session_ready', me.sessionReady.bind(this));
      CONTROLLER.fix.on('session_closed', me.sessionClosed.bind(this));


    },

   marketGridBlinking: function(blinkType) {
        this.blinkType = blinkType;
   },

    cellContextMenuHandler : function(view, record, item, index, e) {
        var me = this;
        e.stopEvent();
        me.hidePanel();
        if (!me.view.isWindowed) return;
        me.contextViewRecord = record;
        if (Boolean(record.data.security)) {
          me.sourceTypeFix.setChecked(true);
        } else {
          me.sourceTypeIex.setChecked(true);
          if (Boolean(record.data.rawSecurity)) {
            me.sourceTypeFix.setDisabled(false)
          } else {
            CONTROLLER.fix.getSecurity(record.data.Symbol).then(
                function (securites) {
                  record.data.rawSecurity = securites.length > 0 ? securites[0] : null;
                  me.sourceTypeFix.setDisabled(!record.data.rawSecurity)
                })
          }
        }

        me.sourceTypeIex.setDisabled(record.data.src !== 'iex')

        me.gridContextMenu.showAt(e.getXY());
        return false;
    },

    setUrl:function(symbols, group, groupSrc){
        var me = this;

        function  processGroup(append) {
            var ar = [];
            symbols.forEach(function(symbol){
                /* var security = me.getFixKey(group.Server, group.Provider, symbol);
                 for (var k in me.mapToYahoo){
                 record.data[me.mapToYahoo[k]] = security[k];
                 }*/
                if (!me.view.fixSymbols) {
                    me.view.fixSymbols = [];
                }
                me.view.fixSymbols.push({Symbol: symbol, server:group.Server, exchange: group.Provider});
                var obj = {
                    Symbol : symbol,
                    symbol : symbol,
                    server : group.Server,
                    exchange: group.Provider,
                    security:{exchange: group.Provider, server: group.Server},
                    };
                ar.push(obj);
                //for (var k in me.mapToYahoo){
                //    record.data[me.mapToYahoo[k]] = record.data.security[k];
                //}
            });
            me.getView().down('grid').store.loadData(ar, append);


        }

        if (symbols) {
            if (me.view.symbols && SETTINGS.marketgrid.questionOnGroupSwitch) {
                Ext.MessageBox.show({
                    title: 'Current tab is not empty',
                    msg: 'Would you like:',
                    modal:true,
                    buttons: Ext.MessageBox.YESNOCANCEL,
                    buttonText: {
                        yes: "Override",
                        no: "Append"
                    },
                    scope: this,
                    fn: function (choice) {
                        if (choice) {
                            var isClear = choice === 'yes', addStart = '';
                            if (isClear) {
                                me.clear();
                                me.view.symbols = '';
                             } else {
                                addStart = '+';
                            }
                            if (group) {
                                if (group.Server) {
                                    processGroup(!isClear);
                                } else {
                                    if (group.Src && group.Src.toLowerCase() === 'iex') {
                                        me.view.symbols += addStart + symbols;
                                    }
                                }
                            } else {
                                me.view.symbols += addStart + symbols;
                            }
                            me.storeTab();
                            me.setUrl();
                        }
                    }
                });

               return;
            } else {
                me.clear();
                if (group && group.Server) {
                    processGroup();
                } else {
                    if (groupSrc && groupSrc.toLowerCase() === 'iex') {
                        me.view.symbols = symbols;
                    }
                }
                me.storeTab();
                me.setUrl();

            }
            return;
        }
        if (me.cleared && !!me.view.symbols) me.view.setLoading(true);
        if (me.ds){
            if (me.view.symbols || me.view.fixSymbols.length > 0 ) {
                if (me.view.symbols) {
                    me.ds.setUrl(me.view.symbols);
                }

                me.ds.resume(me.view.symbols, me.view.fixSymbols);
            } else {
                me.ds.stop();
            }
        } else {
            me.startUpdates();
        }

    },

    setTab:function(tab) {

      function clearFirstPlus(s) {
        if (typeof s == 'undefined') {
          s = '';
        }
        if (s.charAt(0) === "+") {
          s = s.substr(1);
        }
        return s;
      }

      var me = this;
      //tab - can be number - index in the me.tabs or
      if (typeof tab == 'string') {
        tab = _.findIndex(me.tabs, {name: tab});
      }
      if (me.currentTab) {
        me.currentTab.symbols = clearFirstPlus(me.needReSetViewSymbols ? me.setViewSymbols() : me.view.symbols);
        me.currentTab.fixSymbols = me.view.fixSymbols || [];
      }
      me.clear();
      me.currentTab = me.tabs[tab];
      var usedSessions = {};
      if (me.view.symbols || me.view.fixSymbols && !me.currentTab.table) {
        //old format
        me.view.symbols = clearFirstPlus(me.currentTab.symbols);
        me.view.fixSymbols = me.currentTab.fixSymbols || [];
      } else {
        me.currentTab.table = me.currentTab.table || [];
        me.view.symbols = '';
        me.view.fixSymbols = [];
        var ar = [];
        Ext.each(me.currentTab.table, function (d) {
          if (d.activeSrc === 'iex') {
            me.view.symbols += "+" + d.Symbol;
            ar.push(d)
          } else {
            var obj = Object.assign({}, d, {security: {server: d.server, Symbol: d.symbol}});
            delete obj.server;
            me.view.fixSymbols.push(d);
            usedSessions[d.server] = 1

            ar.push(obj)
          }
        });
        me.getView().down('grid').store.loadData(ar);
      }
      me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);

      me.setUrl();
      Object.keys(usedSessions).map(function (sessionName) {
        var ses = CONTROLLER.fix.getSession(sessionName);
        if (!ses || (ses.websocket && !ses.connected)) {
          me.sessionRowHandle(sessionName, true);
        }
      });
    },

    storeTab: function(){
        var me = this;
        if (me.currentTab) {
           //$$$ me.currentTab.symbols = me.needReSetViewSymbols ? me.setViewSymbols() : me.view.symbols;
            if (me.lookupReference('btnDynamic')) {
                me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
            }
            //$$$me.currentTab.fixSymbols =  me.view.fixSymbols;
            me.currentTab.table = [];
            Ext.each(me.getView().down('grid').store.data.items, function(item){
                var server = item.data.security ? item.data.security.server : item.data.rawSecurity ? item.data.rawSecurity.server : '';
                var saveItem =
                {Symbol: item.data.Symbol, server:server, src: item.data.src, activeSrc: item.data.security ? 'fix': 'iex' };
                me.currentTab.table.push(saveItem);
            });
        }
    },

    clear:function() {
        if (this.ds) {
            this.storeTab();
            this.view.symbols = "";
            this.view.fixSymbols = [];
            this.ds.stop();
            this.getView().down('grid').store.loadData([])
            this.cleared = true;
        }

    },
    //http://search.cpan.org/~edd/Finance-YahooQuote/YahooQuote.pm
    getBlinkClass: function(dir, ani) {
       var b;
        switch (SETTINGS.marketgrid.blinking) {
          case '0':
            b = '';
            break;
          case '1':
            b = Ext.String.format('market-grid-cell-{0}-color', dir);
            break;
          case '2' :
            b = ani ? Ext.String.format('market-grid-cell-{0}', dir) : '';
        }
       return Ext.String.format('market-grid-cell-arrow-{0} {1}', dir, b);
    },

    getArrowCss:function(delta, ani) {

        if (delta == 0)
            return 'market-grid-cell-blank';
        else if (delta < 0) {
            return this.getBlinkClass('down', ani);
        } else {
          return this.getBlinkClass('up', ani);
        }
    },

    symbolRenderer: function (val, meta, rec) {
        var srcType = rec.data.security ? 'fix' : rec.data.yahoo ? 'yahoo' :  'iex';
         if (!!rec.data.country){
           rec.data.__country=true;
           rec.data.Symbol = rec.data.Symbol.trim();
             return Ext.String.format('<span style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;">{0}</span>'+
                     '<div class="market-src-{2}"></div>',
                 val.split(':').shift(), rec.data.country.replace(" ", "-"), srcType);
         } else {
             return Ext.String.format('<span style="padding-left: 18px;">{0}</span><div class="market-src-{1}"></div>', val.split(':').shift(), srcType );
         }
    },
    stockExchangeRenderer: function (val, meta, rec) {
        return Ext.String.format('<span style="color:#888">{0}</span> {1}', rec.data.server, val );
    },
    prepareGridColumns : function() {
        var me = this, names=[];
         me.floatFields = [];

        function isHidden(nm,ind) {
            if (me.view.columns) {
                if (_.isObject(me.view.columns[0])) {
                    return ind < me.view.columns.length  ? me.view.columns[ind].hidden : true;
                } else {
                    return  me.view.columns.indexOf(nm) < 0
                }
            } else {
                return  me.getViewModel().visibleColumns.indexOf(nm) < 0;
            }
        }
        function getRenderer(nm) {
            var fun =   function (value, metaData, record, row, col, store) {
                var delta = 'delta_' +  nm,
                    ani = true ;// !!record.data.hasOwnProperty("_"+delta);
                delta = record.data.hasOwnProperty(delta) ? (record.data[delta] || 0 ): 0;
                metaData.tdCls = me.getArrowCss(delta, ani);
//                if(ani && delta !=0){
//                    console.log("-> "+nm + " delta= "+delta +" "+metaData.tdCls);
//                }
                value = value ? parseFloat(value) : ''
                if ( nm === 'ChangePercent'  && value) {
                  value +='%';
                }
                return value;
            };
            return fun;

        }
        var columns = [];
        var fields = Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields();
        for (var j = 0; j < fields.length; j++) {
            var nm = fields[j].name,
                col = {
                    text:nm,//Radarlite.Util.getColumnText(nm, 'marketColumns'),
                    dataIndex:nm,
                    hidden:isHidden(nm, j),
                    type:fields[j].type
                };
            names.push(nm);
            if (fields[j].type == "float"){
                col.renderer = getRenderer(nm);
                col.align = 'right';
                me.floatFields.push(nm);
            } else if (nm == "Symbol") {
                col.renderer = me.symbolRenderer;
            } else if (nm == "Exchange") {
                col.renderer = me.stockExchangeRenderer;
                col.align = 'right';
            }
            columns.push(col);
        };
        // if(me.getViewModel().getStore('Symbols')) {
        //    me.getViewModel().getStore('Symbols').load();
        // }
        return top.tools.Util.setGridColumnsOrder(me.view.columns, columns, WINDOWSMNG.getColumnsByClass(this.view.$className));
    },


    lookupSymbolHandler:function (combo, record, eOpts) {
        if (record.data){
            var me = this,
                model = this.getViewModel(),
                symbols = this.view.symbols,
                symbol = record.data.symbol,
                gridStore = this.getView().down('grid').store;

            if (record.data.group){
                var r = CONTROLLER.serverFiles.getData('groupItems', 'groupId', record.data.group);
                if (r && r.symbols) {
                    this.setUrl(r.symbols, record.data.group, record.data.src);//, Ext.getCmp('openInNewTab').getValue());
                } else if (!r || !r.symbols) {
                    Ext.MessageBox.show('Group is empty');
                }
            } else {
                if (record.data.security) {//it is FIX
                    record.data.Symbol = record.data.Symbol || record.data.symbol;
                    var fixKey = me.getFixKey(record.data.security.server, record.data.Symbol),
                        indRec = gridStore.findBy(function(r){
                        return r.data.security ?  (me.getFixKey(r.data.security.server,
                         r.data.Symbol) == fixKey) : false;
                    })
                if (indRec >= 0) {
                  var gridView = this.getView().down("grid").getView(),
                      rec = gridStore.getAt(indRec);
                  gridView.getSelectionModel().select(rec, false, false);
                  Ext.fly(gridView.getNode(indRec)).scrollIntoView();
                } else {

                  for (var k in me.mapToYahoo) {
                    record.data[me.mapToYahoo[k]] = record.data.security[k];
                  }
                  record.data.Exchange = record.data.exchange;
                  gridStore.add(record.data);
                  if (!this.view.fixSymbols) {
                    this.view.fixSymbols = [];
                  }
                  this.view.fixSymbols.push({
                    Symbol: record.data.Symbol,
                    server: record.data.security.server,
                    exchange: record.data.security.exchange,
                    src: record.data.src
                  });
                  this.setUrl();
                }
              } else if (("+" + symbols+'+').indexOf('+'+symbol+'+') < 0 && record.data.src === 'iex') {
                symbols += "+" + symbol;
                this.view.symbols = symbols;
                this.setUrl();
              } else {
                var rec = gridStore.findRecord("Symbol", symbol, false, false, true);
                if (rec) {//&& index < store.pageSize ){//&& index >= index1 && index < index2) {

                  var gridView = this.getView().down("grid").getView(),
                      rowIndex = gridStore.indexOf(rec);
                  gridView.getSelectionModel().select(rec, false, false);
                  Ext.fly(gridView.getNode(rowIndex)).scrollIntoView();
                }
              }

            }
            combo.clearValue();
            this.storeTab();
        }
    },
    beforequeryLookupSymbol:function(plan){
     //   plan.query = Ext.urlEncode(plan.query);
     // console.log('plan.query '+plan.query);

    },
    collapseLookupSymbolHandler: function(combo){
        combo.reset();
    },
    refreshTable:function(){
        var model = this.getViewModel(),
            gridStore = this.getView().down('grid').store;
        model.notify();
        gridStore.load();
    },
    setButtons: function(inprocess,all) {
       // this.lookupReference('startBtn').setDisabled(inprocess);
       // this.lookupReference('stopBtn').setDisabled(!inprocess || all);
       // this.lookupReference('reqDelay').setDisabled(inprocess);

    },

    getFixKey:function(server,  symbol){
        return server +'_' +symbol ;//+ exchange + '_' +symbol
    },

    startUpdates:function(){
        var me = this,
            appendSectorRequests = [],
            view = me.getView().down('grid'),
            store = view.getStore(),
            sectorSymbolservice,
            serverFilesService = CONTROLLER.serverFiles,
            gridColumns = view.query('gridcolumn:not([hidden])');
            if (!serverFilesService || !store) {
                Ext.defer(function(){
                    me.startUpdates();
                }, 100);
                return;
            }
        sectorSymbolservice = Ext.create('top.service.SymbolSector');
       /* if (me.view.symbols == ""){
            if (me.ds){
                me.ds.stop();
            } else {
                return;
            }
        }*/
        function getColumnIndex(dataIndex) {
            for (var i = 0; i < gridColumns.length; i++) {
                if (gridColumns[i].dataIndex == dataIndex) {
                    return i;//gridColumns[i].fullColumnIndex;
                }
            }
            return -1;
        }

        function doAppendSector() {
        /*    if (appendSectorRequests.length > 0) {
                var row = appendSectorRequests.shift();
                sectorSymbolservice.getRowSymbolSector(row, function (r, sector) {
                    if (typeof sector === undefined) {
                        sector = "";
                    }
                    r.Sector = sector;
                    console.log('try set sector ' + r.Symbol + '=' + sector);
                    var rec = store.getById(r.Symbol)
                    if (rec) {
                        rec.Sector = sector;
                        var rowNode = view.view.getNode(rec);
                        if (rowNode) {
                            var ind = getColumnIndex('Sector');
                            if (ind >= 0) {
                                var cellInner = rowNode.childNodes[0].childNodes[0].childNodes[ind].childNodes[0];
                                if (cellInner) {
                                    Ext.fly(cellInner).dom.innerHTML = sector;
                                    console.log('set sector-done ' + r.Symbol);
                                }
                            }
                        }
                    }
                    doAppendSector();


                });
            }*/

        }

        function appendSector(data){
           /* if (!(data instanceof Array)) {
                data = [data];
            }
            appendSectorRequests = appendSectorRequests.concat(data);
            doAppendSector();*/
        }

        var par={};
        if (!me.fields) {
            me.fields = Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields();
        }


        if (me.ds) {
            me.ds.resume(me.view.symbols, me.view.fixSymbols);
        } else {
            me.ds = Ext.create('top.tools.DataSource', {
                keyIndex: 'Symbol',
                fixSymbols : me.view.fixSymbols,
                symbols: me.view.symbols.length,
                delay: 15000, //env=store://datatables.org/alltableswithkeys
                url: me.view.symbols,
                prepareValue: function(value, key) {
                        if (me.floatFields.indexOf(key) >= 0) {
                            return value ? parseFloat(value) : '';
                        } else {
                            return value;
                        }
                }
            })
        me.ds.start(par, function(changes, isChanges, isAdd) {
           var gridStore = me.getView().down('grid').getStore();
           //console.log('CHANGES', changes, isChanges, isAdd);
           if (!isChanges) {
                //append external data - country
                //serverFilesService.fillCountry(changes);
                me.view.setLoading(false);
                me.cleared = false;

                //$$$store.loadData(changes, isAdd); //changes is array objects
               Ext.each(changes, function (row, ind) {

                   if (row.security){
                       //FIX
                       var fixKey = row.security.server +'_'+ row.Symbol;
                       var indRec = gridStore.findBy(function(r){
                           if (r.data.security || r.data.server){
                               var ser = r.data.security.server || r.data.server;
                               return me.getFixKey(ser,  r.data.Symbol) == fixKey;
                           } else {
                               return false;
                           }
                       })
                   } else {
                       var indRec = gridStore.findBy(function(r){
                           return r.data.Symbol == row.Symbol;
                       })
                   }
                   delete row.id;
                   if(indRec >= 0) {
                       rec = gridStore.getAt(indRec);
                       rec.set(row);
                   } else {
                       if (!row.country) {
                           row.country = CONTROLLER.serverFiles.getCountry(row.Symbol);
                       }
                       if (!row.src) {
                         row.src = 'iex';
                       }
                       gridStore.add(row);
                   }
               })
               appendSector(changes);
            } else {
                gridColumns = me.view.query('gridcolumn:not([hidden])');
                Ext.each(changes, function (rowChange, ind) {
                    var rowChanges = rowChange.data,
                        rec, cellInner;
                        var indRec = gridStore.findBy(function(r){
                          if (rowChange.row){
                             return   r.data.Symbol == rowChange.row;
                          } else {
                            return r.data.security ? (
                                me.getFixKey(r.data.security.server,
                                    r.data.Symbol) == rowChange.fixKey) : false;
                          }

                        });

                    if(indRec >= 0) {
                        rec = gridStore.getAt(indRec);
                    }
                    rowNode = view.view.getNode(rec);

                    if (rec) {
                          Ext.iterate(rowChanges, function (ar, i) {
                            //console.log('getColumnIndex '+ ar[0]+'->'+ind+' rowChange.row='+rowChange.row);
                            var  deltaName = 'delta_' + ar[0];
                            rec.data[ar[0]] = ar[1];
                            var ind = getColumnIndex(ar[0]), td=null;
                            if (me.floatFields.indexOf(ar[0]) >=0 ) {
                                    var newDelta = isNaN(ar[1]) || isNaN(ar[2]) ? 1 : ar[1] - ar[2];
                                    if (newDelta != 0) {
                                        rec.data[deltaName] = newDelta;
                                        if (rowNode && ind >= 0) {
                                            td = rowNode.childNodes[0].childNodes[0].childNodes[ind];
                                            Ext.fly(td).removeCls(['market-grid-cell-arrow-down', 'market-grid-cell-down', 'market-grid-cell-down-color',
                                                'market-grid-cell-arrow-up', 'market-grid-cell-up', 'market-grid-cell-up-color']);
                                            td.offsetWidth = td.offsetWidth;//// -> triggering reflow /* The actual magic */https://css-tricks.com/restart-css-animation/
                                          var cls = me.getArrowCss(newDelta, true);
                                            Ext.fly(td).addCls(cls);
                                        }
                                    }
                            } else {
                                    if (ar[0]==='country' && !rec.data.__country) {
                                      rec.set("Symbol",rowChange.row+' ');
                                    } else if (rowNode && ind >= 0) {
                                        td = rowNode.childNodes[0].childNodes[0].childNodes[ind];
                                    }

                            }
                            if(td) {
                                cellInner = td.childNodes[0];
                                var addon =  ar[0] === 'ChangePercent' ? '%' :'';


                                if (ar[0] !== 'Symbol') {
                                  Ext.fly(cellInner).dom.innerHTML = ar[1] ? ar[1]+addon  :  '';
                                }

                            }

                        });
                    }
                });
                if (!_.isEmpty(serverFilesService.addedCountries)) {
                    Ext.iterate(serverFilesService.addedCountries, function (symbol, country) {
                        var nodes =  Ext.dom.Query.select('span:nodeValue('+symbol+')');
                        Ext.each(nodes, function (n) {
                            if (country){
                                Ext.fly(n).setStyle('background', 'url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/' + country.replace(" ", "-") + '.png) left center no-repeat');
                            }
                        });
                        //<span style="background:url(Images/Flags/16x16/.png) left center no-repeat;padding-left: 18px;">IVVB11F.SA</span>
                    });
                    serverFilesService.addedCountries = {};
                }

            }
             return true;
        },

        function appendCallback(data){
            appendSector(data);
            me.view.setLoading(false);
            data.country = data.country ||  serverFilesService.getCountry(data.Symbol)
            var datas = store.add(data);
            return _.find(datas,function(d) {
                return d.Symbol == data.Symbol;
            })
        }
        );
            me.ds.resume(me.view.symbols,  me.view.fixSymbols);
        }

        me.setButtons(true);


    },


    testChanges: function() {
        var me = this,
            view = me.getView().down('grid'),
            gridColumns = view.query('gridcolumn:not([hidden])'),
            store = view.getStore(),
            storeData = store.getData().items[0].data,
            changes = [['Bid', '100'], ['Ask', 100]],
            rec = store.getAt(0)

        function getColumnIndex(dataIndex) {
            return gridColumns.findIndex(function(c){ return c.dataIndex === dataIndex})
        }

        rowNode = view.view.getNode(rec);
        if (rec) {
            Ext.iterate(changes, function (ar, i) {
                var ind = getColumnIndex(ar[0]);
                if (rowNode && ind >= 0) {
                    var td = rowNode.childNodes[0].childNodes[0].childNodes[ind],
                    //    bkgTbl = Ext.fly(node).getStyle('backgroundColor');
                        delta = 'delta_' + ar[0];
                    delta = 1;//rec.data.hasOwnProperty(delta) ? rec.data[delta] : 0;

                    if (td) {
                        if (Ext.fly(td).hasCls('market-grid-cell-up')) {
                            delta = rec.data[delta] = -1;
                        } else {
                            delta = rec.data[delta] = 1;
                        }
                        Ext.fly(td).removeCls(['market-grid-cell-arrow-down', 'market-grid-cell-down',
                            'market-grid-cell-arrow-up', 'market-grid-cell-up']);
                        td.offsetWidth = td.offsetWidth;//// -> triggering reflow /* The actual magic */https://css-tricks.com/restart-css-animation/
                        Ext.fly(td).addCls(me.getArrowCss(delta, true));
                    }
                }
            });
        }
    },

    getSnapshot:function () {
        var me = this,
            view = this.getView().down('grid'),
            cols = top.tools.Util.prepareGridColumns(view.columns);
        WINDOWSMNG.saveInLocalStorageColumns(this.view.$className, cols)

        return this.view.getSnapshot(
            {
              // symbols:me.view.symbols,
               tabs : me.view.tabs ,
               columns:cols
            }
        );
    },

    cellBeforeDrop : function (node, data, overModel, dropPosition, eOpts) {
        if (data.view.id == node.boundView)
            data.copy = false;
    },

    cellDblClick : function(view, td, cellIndex, record, tr, rowIndex, e, Opts){
        var dataIndex = view.getHeaderCt().getHeaderAtIndex(cellIndex).dataIndex,
            isSell = dataIndex === 'Bid',
            isBuy  = dataIndex === 'Ask';
        if (isBuy || isSell ) {
                WINDOWSMNG.recreateOneWindow('top.view.order.orderWin',
                    {
                        symbol: record.data.Symbol, record: record.data,
                        priceColumnName: dataIndex
                    });

        }
    },


    setViewSymbols: function() {
        var store = this.view.down('grid').getStore(), s= [];
        store.each(function(r){
            s.push(r.data.Symbol);
        });
        this.view.symbols = s.join('+');
        this.needReSetViewSymbols = false;
        return this.view.symbols;
    },


    cellDrop: function (node, data, overModel, dropPosition, eOpts) {
        this.needReSetViewSymbols = true;
    },

    rebuildSymbols: function(records) {
        var me =this;
        var arIEX = this.view.symbols.split('+');
        Ext.iterate(records, function(rec,i){
            var ar =   arIEX;
            var ind = ar.indexOf(rec.data.Symbol);
            if (ind >= 0){
                ar.splice(ind, 1)
            }
          me.removeFIXSymbol(rec);
        });
         this.view.symbols = arIEX.join('+');

        this.setUrl();
    },

    onDragOut:function(records, view){
        var tv = this.view.down('tableview');
        if (tv === view && records.length > 0) {
            this.rebuildSymbols(records);

            var store = this.view.down('grid').getStore();
            store.remove(records);
        }

    },


    toggleGridTab: function(container, button, pressed) {
    //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
        if (pressed) {
            this.setTab(button.getText());
        } else {
            this.storeTab()
        }

    },
    chooseGroup: function(btn){
        if  (!btn.groupselector || (btn.groupselector && btn.groupselector.destroyed)){
            var w = Ext.create('top.view.marketgrid.GroupSelector', {marketgridController: this});
            btn.groupselector = w;
            w.show();
        } else if (btn.groupselector){
            WINDOWSMNG.setActiveWindow(btn.groupselector);
        }
    },
    onShowWin: function() {
        if (this.hidden && this.ds) {
            this.ds.resume(this.view.symbols, this.view.fixSymbols, true);
        }
    },
    onHideWin: function() {
        if (this.ds){
            this.ds.stop();
        }
        this.hidden =true;

    },
    onCloseWin: function(){
        this.stopped = true;
        if (this.panel.isVisible()) {
            this.panel.close();
        }

        if (this.ds){
            this.ds.stop();
        }
       CONTROLLER.fix.un('session_ready', this.sessionReady.bind(this));
       CONTROLLER.fix.un('session_closed', this.sessionClosed.bind(this));
        this.view.up('window').un('activate', this.onWindowActivate);
        WINDOWSMNG.un('marketGridBlinkingChanged', this.marketGridBlinking);


    },

    onWindowActivate:function(){
        var me = this,
            l = me.lookupReference('lookupSymbol');
        if (l){
            l.focus('', 100);
        }
    },


    selectGridRow :	function (view, record, index, eOpts) {
        if (this.currentTab.dynamic) {
            WINDOWSMNG.fireEvent('marketgrid_row_change', {record: record.data});
        }
    },

        setDynamic:function(value, symbol){
            this.currentTab.dynamic = value;

        },

    setForex:function(value, symbol){
        var lk = this.lookupReference('lookupSymbol');
        lk.store.setYahooFilter(value ? 'C' : 'SEF');
    }

    ,testFocus:function(){
        this.lookupReference('lookupSymbol').focus('', 100);

    },
    containerClick:function(){
        this.lookupReference('lookupSymbol').focus('', 50);
    },

    timer: 0,
    panel: Ext.create('Ext.panel.Panel', {
        autoShow: false,
        floating: true,
        modal: false,
        padding:0,
        style: {padding: 0, margin:'1px'},
        items : [Ext.create('top.view.marketgrid.IexSymbol', {})],
        showInfo: function(xy, rec, me) {
            if(me.timer){
                clearTimeout(me.timer);
                me.timer = 0;
            }

            if (rec.Symbol.endsWith(':FX')) {
                 me.panel.hide();
              return;
            }
            if (!me.iexSymbol){
                me.iexSymbol = me.panel.items.items[0];
            }

            if (me.iexInforms[rec.Symbol]) {
                me.iexSymbol.update(me.iexInforms[rec.Symbol]);
            } else {
                me.iexSymbol.update({symbol:rec.Symbol});

                Ext.Ajax.request({
                   url: CONTROLLER.proxyUrl +'/company?symbol=' + encodeURI(rec.Symbol),
                   success: function(response, opts) {
                        var obj = Ext.decode(response.responseText);
                        obj.symbol = rec.Symbol;
                        me.iexInforms[rec.Symbol] = obj;
                        me.iexSymbol.update(obj);
                    }
                });

            }
            me.panel.showAt(xy);

        }
    }),
    canShowTooltip: function(data) {
        return data.iex && !data.Symbol.endsWith('.FX')
    },

    hidePanel: function(isClose) {
        var me = this;
        if (me.panel.isVisible()) {
            if(me.timer){
                clearTimeout(me.timer);
                me.timer = 0;
            }

            if (isClose) {
                me.panel.close();
            } else {
                me.panel.hide();
            }
        }
    },
    startTimer: function () {
        var me = this;
        me.timer = setTimeout(function () {
            me.hidePanel();
            me.timer=0;
        }, 1000)
    },

    stopTimer: function () {
        var me = this;
        if (me.timer) {
            clearTimeout(me.timer);
            me.timer = 0;
        }
    },
   itemMouseEnter: function (grd, record, item, index, e, eOpts) {
        var me = this;

        if (me.canShowTooltip(record.data) && e.position.colIdx >=0 && grd.getHeaderAtIndex(e.position.colIdx).dataIndex === 'Symbol') {
            var xy = e.getXY();
            xy[0] += 50;
            xy[1] += 10;
            if (me.timer) {
                me.stopTimer();
            }
            me.panel.showInfo(xy, record.data, me);

        }
    },
    itemMouseLeave: function (grd, record, item, index, e, eOpts) {
        if (this.canShowTooltip(record.data) ) {
            this.startTimer();
        }
    },

  removeIEXSymbol: function (record) {
    var ar = this.view.symbols.split('+'). filter(function(s){return s});
    var ind = ar.indexOf(record.data.Symbol);
    if (ind >= 0) {
      ar.splice(ind, 1)
    }
    this.view.symbols = ar.join('+');
  },
  addIEXSymbol: function (record) {
    this.view.symbols += '+' + record.data.Symbol
  },
  removeFIXSymbol: function (record) {
    var me = this;
    record.data.security = null;
    if (this.view.fixSymbols) {
      var ind = this.view.fixSymbols.findIndex(function (fs) {
        return fs.Symbol === record.data.Symbol
      })
    }
    if (ind >= 0) {
      var fixObj = this.view.fixSymbols.splice(ind, 1);
  //    me.ds.unsubscribeFix(fixObj[0]);
    }
  },
  addFIXSymbol: function (record) {
    this.view.fixSymbols.push({
      Symbol: record.data.Symbol,
      server: record.data.security.server,
      exchange: record.data.security.exchange,
      src: record.data.src
    });
  },
  clearRecord:function(record) {
    const numFields = ['Ask','AskSize','Bid', 'BidSize', 'Change','ChangePercent','Close','Dividend','High', 'LastTradeVolume', 'Low', 'MarketCap', 'PE_Ratio'];
    const strFields =['Currency','LastTradeDate', 'LastTradePrice', 'LastTradeTime', 'Open',  'Volume'];
    numFields.forEach(function(fld){ record.data[fld] = ''})
    strFields.forEach(function(fld){ record.data[fld] = ''})
    this.getView().down('grid').getView().refreshNode(record);
  },
  switchSourceType: function (item, e, eOpts) {
    var me = this;
    var source = item.config.data.toLowerCase();
    var record = me.contextViewRecord;
    console.log('source switcher', source, record);
     var gridStore = me.getView().down('grid').store;
    if (source === 'fix') {//it is FIX
      if (record.data.rawSecurity) {
        record.data.security = record.data.rawSecurity;
        me.removeIEXSymbol(record);
        me.addFIXSymbol(record);
        me.setUrl();
        me.clearRecord(record);
      }
    } else if (("+" + this.view.symbols).indexOf(record.data.Symbol) < 0 ) {
      me.removeFIXSymbol(record);
      me.addIEXSymbol(record);
      me.setUrl();
      me.clearRecord(record);

    }
  },
  sessionRowHandle: function(sessionName, isClosed) {
    var me = this;
    var grid = me.getView().down('grid');
    var gridView = grid.getView();
    var gridStore = grid.getStore();
    for (var i = 0; i < gridStore.data.length; i++) {
      var element = Ext.get(gridView.getRow(i));
      var record = gridStore.getAt(i);
      if (record.data.security || record.data.server){
        var ser = record.data.security ?  record.data.security.server : record.data.server;
        if (ser && ser.indexOf(sessionName)===0) {
          record.data.disconnected = isClosed;
          if (isClosed) {
            element.addCls('disconnected-row');
          } else {
            element.removeCls('disconnected-row');
          }
        }
      }
    }
  },
  sessionReady: function(sessionName) {
    var me = this;
    console.log('sessionReady!!!!!!!!!!!!!!!!!!!', sessionName);
    me.sessionRowHandle(sessionName, false);
  },
  sessionClosed: function(sessionName) {
    var me = this;
    console.log('sessionClosed!!!!!!!!!!!!!!!!!', sessionName);
    me.sessionRowHandle(sessionName, true);
  },


});
