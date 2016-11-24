Ext.define('top.view.forex.ForexWinController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.forex',
  yahooTags: [],
  getSnapshot:function () {
    var me = this;
    function clearFirstPlus(s){
      if (typeof s == 'undefined') {
        s = '';
      }
      if(s.charAt(0) === "+") {
        s = s.substr(1);
      }
      return s;
    }
    return this.view.getSnapshot(
        {
            symbols :  clearFirstPlus(me.view.symbols),
            fixSymbols : me.view.fixSymbols || [],
            delay :   me.view.delay
        });
  },
  init: function() {
    var me = this,
        forexGroup = 31;
    me.tradeTiles = me.lookupReference('tradetile');
    me.yahooDataReq = "";
    me.forexFields = [];
    Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields().forEach(function(fld){
      if (fld.forex && fld.yahoo){
        me.yahooDataReq += fld.yahoo;
        me.yahooTags[fld.name] = fld.yahoo;
        me.forexFields.push(fld);
      }
    });
    me.contextMenu = Ext.create('Ext.menu.Menu', {
      items: [
        Ext.create('Ext.Action', {
          iconCls: 'icon_delete',
          text: 'Delete',
          handler: function (widget, event) {
             var store = me.tradeTiles.getStore();
              var ar = me.view.symbols.split('+');
              var ind = ar.indexOf(me.contextRecordData.data.Symbol);
              store.remove(me.contextRecordData);
              if (ind >= 0){
                 ar.splice(ind, 1)
              }
              me.setUrl(ar.join('+'));
             me.setSizes(me.tradeTiles, me.tradeTiles.getWidth());
            }

        })
      ]
    })
  },
  initViewModel: function(viewModel) {
    viewModel.set("labelSearchSymbol", STRINGS.get('searchSymbol'));
    viewModel.set("labelArmed", STRINGS.get('armed'));
  },

 /*loadTest : function(ar) {
    var me = this;
    Ext.each(ar, function(obj){
      me.populateTradeValues(obj, true);
      var store = me.tradeTiles.getStore();
      if (store) {
        var record = store.findRecord( 'Name', obj.Name);
        if (record){
          me.refreshRecord(record);
        }
      }
    });
  },

  loadData: function() {
      var me = this,
          objs = [], i = 0;
      for (i = 0; i < 3; i++) {
        var o = {
          Bid: 51.01,
          BidLeft:'', BidCenter:'', BidRight:'',
          delta_Bid: 1, delta_Ask:-1, delta_Bid_changed: true,delta_Ask_changed:false,
          Ask: 52.00,
          AskLeft:'', AskCenter:'', AskRight:'',
          Currency: 'USD', Spread: 10,
          Name: 'Name' + i, CountryName1: 'Cuba', CountryName2: 'Egypt'
        };
        objs.push(o)
      }
    me.tradeTiles.store.loadData(objs);
    Ext.defer (function(){
      me.loadTest.call(me, objs);
    }, 1000);

  },*/

  itemContextMenu: function(view,record,item,index, e){
    e.stopEvent();
    this.contextRecordData = record;
    this.contextMenu.showAt(e.getXY());
  },

  populateTradeValues: function(obj, setColor) {
    var LEFT = 'Left', CENTER='Center', RIGHT='Right';
    function devide(v, prefix, obj, precLen){
      var ar = v.split('.'), rest='', l;
      if(ar.length == 1) {
        ar.push(new Array(precLen+1).join('0'));
      }
      if (ar.length == 2){
        l = ar[1].length
        while (l < precLen) {
          ar[1]+='0';
          l = ar[1].length
        }
        if (l>=3){
          obj[prefix+RIGHT]= ar[1].substr(l - 1);
          obj[prefix+CENTER]= ar[1].substr(l - 3, 2);
          rest = l>3 ? ar[1].substr(0, l - 3) : '';
         // console.log("rest="+rest+" "+ar[0]+"."+ar[1]);
        } else if (l==2) {
          obj[prefix+RIGHT]= '';
          obj[prefix+CENTER]= ar[1];
        } else if (l==1) {
          obj[prefix+RIGHT]= '';
          obj[prefix+CENTER]= ar[1]+'0';
        } else {
          obj[prefix+RIGHT]= '';
          obj[prefix+CENTER]= '00';
        }
        obj[prefix+LEFT]= ar[0] + (ar.length ==2 ? '.' :'') + rest;
      }

    }
    var b = ""+obj.Bid, a = ""+obj.Ask;
    if (b && a ) {
      var  precLen = Math.max(b.split('.').pop().length,a.split('.').pop().length);
      devide(b, 'Bid', obj,  precLen);
      devide(a, 'Ask', obj,  precLen);
      obj.Spread = (parseInt(obj.AskCenter) - parseInt(obj.BidCenter)) || 0;
    }
    obj.LeftColor = setColor ?   (obj.delta_Bid > 0 ? 'green': 'red') :'gray';
    obj.RightColor = setColor ?   (obj.delta_Ask > 0 ? 'green': 'red') :'gray';
    obj.LeftDir = obj.delta_Bid_changed ? (obj.delta_Bid > 0 ? 'up': 'down') :'';
    obj.RightDir =obj.delta_Ask_changed ? (obj.delta_Ask > 0 ? 'up': 'down') :'';

  },

  boxreadyHandler: function(view, width, height, eOpts ){
    var me = this;

    function blinking(eventOwner) {
      console.log('blinking');
      Ext.fly(eventOwner.parentNode.parentNode.parentNode).removeCls('tt-item-blinking');
      Ext.defer( function(){
        Ext.fly(eventOwner.parentNode.parentNode.parentNode).addCls('tt-item-blinking');
      }, 270);
    }
    /*
    function operation(e, eventOwner, oper){
      var r = me.tradeTiles.getRecord(e.target.parentElement.parentElement.parentNode);
      e.stopEvent();
      if (r) {
        var volume = Ext.fly(Ext.get(e.target.parentElement).query('input')[0]).getValue(),
            req ={
              Gate:  r.data.Gate,
              Market:r.data.Market,
              Symbol:r.data.Symbol,
              BlackBox: r.data.BlackBox,
              CurrencyId: r.data.CurrencyId,
              Volume: volume.replace(/,/g,''),
              Price:   oper == "B" ? r.data.Bid : r.data.Ask,
              TransactionType: '2',
              TransactionState: '2',
              TIF: '0',
              Note: '',
              TradeSide: oper,
              Client: window.user_login,
            }
        if (me.lookupReference('armed').getValue()){
          Radarlite.Util.playSound('rlSoundSendOrder');


          WINDOWSMNG.serverService.sendCommand('REGISTER_ORDER', req, {one:true, handler: function onOrder(xml){
            var msg = Radarlite.Util.get_Msg(xml);
            var srcImg = '<image src="Images/Logos/' +r.data.Symbol +'.png" style="display:block;margin:auto;"/>'
            Radarlite.app.getController("Main").fireEvent('order_result', {result: !msg, isNew:false, msg:msg,srcImg :srcImg});
            blinking(eventOwner);
          } });
        } else {
          r.data.Volume= volume.replace(/,/g,'');
          //r.data.Price:   oper == "B" ? r.data.Bid : r.data.Ask,
          r.data.TransactionType= '2';
          r.data.TransactionState= '2';
          WINDOWSMNG.recreateOneWindow('Radarlite.view.order.orderWin', {record:r.data, isSell:oper=="S",
            onSending: function(){
              blinking(eventOwner);
            }});
        }

      }
    }
*/
    function buyClick(e, eventOwner, t) {
      //operation(e, eventOwner, 'B');
    }

    function sellClick(e, eventOwner, t) {
      //operation(e, eventOwner,'S');
    }

   // if (me.data)
     // me.loadData();
    //else{
      me.boxready =true;
      console.log('$$$$$$ boxready =true;');
   // }
    me.tradeTiles.getEl().on('click', buyClick, me, {delegate: 'a.tt-right'});
    me.tradeTiles.getEl().on('click', sellClick, me, {delegate: 'a.tt-left'});
  },



  setSizes:function(view, curWidth){
    var cbw = Math.floor((curWidth-16-8 - 160)/2) * 2;
    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item').elements, function(el, index){
      Ext.get(el).setWidth(curWidth);
    });

    Ext.each(Ext.select('#'+ view.id+' div.tt-item .tt-header').elements, function(el, index){
      Ext.get(el).setWidth(curWidth-16-8);
    });
    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item .tt-header .tt-header-text').elements, function(el, index){
      Ext.get(el).setWidth((curWidth-16-8)/2);
    });


    Ext.each(Ext.select('#'+ view.id+' div.tt-item .tt-body-holder').elements, function(el, index){
      Ext.get(el).setWidth(curWidth-16-8);
    });

    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item .tt-body-holder .tt-body').elements, function(el, index){
      Ext.get(el).setWidth(curWidth-16-8);
    });

    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item  .tt-body-holder .tt-body .tt-button-operation').elements, function(el, index){
      Ext.get(el).setWidth((curWidth-24)/2 -8);
    });

    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item .tt-body-holder .tt-header-select-editable').elements, function(el, index){
      var e = Ext.get(el);
      if (e) e.setWidth(cbw);
    });


    Ext.each(Ext.select('#'+ view.id+ ' div.tt-item  .tt-body-holder input').elements, function(el, index){
      Ext.get(el).setWidth(cbw -20);
    });



  },

  refreshRecord:function(record){
    function setNodeColor(node, side, color) {
      var btns  = node.query('button.tt-button-operation'),
          trgBtn = Ext.fly(btns[ side== 'left' ? 0 : 1]),
          trgA = Ext.fly(node.query('a.tt-'+side)[0]);

      trgBtn.removeCls(['tt-operation-button-'+side+'-green', 'tt-operation-button-'+side+'-red', 'tt-operation-button-'+side+'-gray',
        'tt-value-up', 'tt-value-down'])
          .addCls('tt-operation-button-'+side+'-'+color)
          .addCls('tt-value-'+( side== 'left' ? data.LeftDir : data.RightDir));

      trgA.removeCls(['tt-'+side+'-redButton', 'tt-'+side+'-greenButton', 'tt-'+side+'-grayButton'])
          .addCls('tt-'+side+'-'+color+'Button');
      var prefix = side=='left' ? 'Bid': 'Ask';
      setTextNode(trgBtn, '.tt-value-left', data[prefix+'Left']);
      setTextNode(trgBtn, '.tt-value-center > span',data[prefix+'Center']);
      setTextNode(trgBtn, '.tt-value-right', data[prefix+'Right']);
    }
    function setTextNode(body, selector, text, numberChild){
      var el =  Ext.fly(body.query(selector)[0]);//.updateText(text);
      if (el && el.dom) {
        textNode =  el.dom.firstChild;
        if (!textNode || (textNode.nodeType !== 3)) {//|| textNode.nextSibling)) {
          textNode = document.createTextNode(text);
          el.dom.insertBefore(textNode, el.dom.firstChild);
        }
        textNode.data = text;
      }
    }
    var me = this, data = record.data,
        el = me.tradeTiles.getNode(record);
    if (el) {
      var ftt = Ext.get(el),
          body = Ext.get(ftt.query('.tt-body')[0]);
      setNodeColor(ftt, 'left', data.LeftColor);
      setNodeColor(ftt, 'right', data.RightColor);
      Ext.fly(body.query('.tt-dir-left')[0]).removeCls(['tt-arrow-up', 'tt-arrow-down']).addCls('tt-arrow-' + data.LeftDir);
      Ext.fly(body.query('.tt-dir-right')[0]).removeCls(['tt-arrow-up', 'tt-arrow-down']).addCls('tt-arrow-' + data.RightDir);
      setTextNode(body, '.tt-spread-text', data.Spread);
    } else {
      console.log('!!el=null');
    }

  },

  resizeHandler:function(view, width, height, oldWidth, oldHeight, eOpts ){
    var minItemWidth = 250,
        optItemWidth = 300,
        maxItemWidth = 350,
        widthActual = view.getWidth();
    console.log('resizeHandler:' +width+', '+height+' ,'+ oldWidth+','+ oldHeight);
    var viewElements = Ext.select('#'+ view.id+' div.tt-item').elements;
    if (!viewElements || viewElements.length <= 0){
      return;
    }
    curWidth = Ext.get(viewElements[0]).getWidth(),
        wWidth =  this.view.up('window').width,
        curWidth = Math.min(curWidth, wWidth);
    inRow =  this.inRow || Math.floor(widthActual/minItemWidth);
    curWidth = 2*Math.floor(widthActual/inRow/2);
    if (curWidth > minItemWidth && curWidth < maxItemWidth) {

    } else if (curWidth > maxItemWidth ){
      inRow = Math.floor(widthActual/minItemWidth);
      curWidth = 2*Math.floor(widthActual/inRow/2);
      if (curWidth > maxItemWidth ){
        curWidth = maxItemWidth;
      }
    } else if (curWidth < minItemWidth) {
      if (inRow == 1) {
        curWidth = minItemWidth;
      } else {
        inRow = Math.floor(widthActual/minItemWidth);
        curWidth = 2*Math.floor(widthActual/inRow/2);
        if (curWidth > maxItemWidth){
          curWidth = maxItemWidth;
        } else if (curWidth < minItemWidth){
          curWidth = minItemWidth;
          inRow = 1;
        }
      }
    } else {
      if (inRow > 1){
        inRow--;
        curWidth = 2*Math.floor(widthActual/inRow/2);
        if (curWidth > maxItemWidth){
          curWidth = maxItemWidth;
        }
      } else {
        curWidth = 2*Math.floor(widthActual/2);
        if (curWidth > maxItemWidth){
          curWidth = maxItemWidth;
        }
      }

    }
    this.inRow = inRow;
    console.log('widthActual=' + widthActual+" curWidth=" + curWidth );
    this.setSizes(view, curWidth);
  },
  resizeHandlerOne:function(view, width, height, oldWidth, oldHeight, eOpts ){
    this.setSizes(view, this.view.up('window').width - 16);
  },

  renderHandler: function(v) {
    var me = this;
    if (!me.view.isOneSymbol) {
      Ext.defer(function () {
        console.log('$$$+++++++++++++++++  renderHandler:');
        /*v.dragZone =*/
        Ext.create('Ext.dd.DragZone', v.getEl(), {
          ddGroup: 'forexDD',
          getDragData: function (e) {
            var sourceEl = e.getTarget(v.itemSelector, 10);
            if (sourceEl) {
              //  sourceEl.draggable =true;
              d = sourceEl.cloneNode(true);
              d.id = Ext.id();
            return (/*v.dragData = */{
              ddel: d,
              //single: true,
              sourceEl: sourceEl,
              repairXY: Ext.fly(sourceEl).getXY(),
              draggedRecord: v.getRecord(sourceEl).data,
            })
            }
          },
          getRepairXY: function () {
            return this.dragData.repairXY;
          }
        })
      }, 1500);
    }

    this.setUrl(this.view.symbols);
    },

  clear:function() {
    if (this.ds) {
      ////this.storeTab();
      this.view.symbols = "";
      this.view.fixSymbols = [];
      this.ds.stop();
     // this.getView().down('grid').store.loadData([])
      this.cleared = true;
    }

  },
  setUrl:function(symbols){
    var me = this;
    if (symbols) {
        me.clear();
        me.view.symbols = symbols;
        me.setUrl();
        return;
    }
    if (me.cleared && !!me.view.symbols) me.view.setLoading(true);
    if (me.ds){
      if (me.view.symbols || me.view.fixSymbols.length > 0) {
        if (me.view.symbols) {
          me.ds.setUrl("select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s=" + encodeURI(me.view.symbols) + "&f="+me.yahooDataReq+"&e=.csv'");
        }
        me.ds.resume(me.view.symbols, me.view.fixSymbols);
      } else {
        me.ds.stop();
      }
    } else {
      me.startUpdates();
    }
  },

  startUpdates:function(){


    var me = this,
       view = me.tradeTiles,
        store = view.getStore(),
        sectorSymbolservice,
        serverFilesService = CONTROLLER.serverFiles;
     if (!serverFilesService) {
      Ext.defer(function(){
        me.startUpdates();
      }, 100);
      return;
    }


    var par={};

    if (me.ds) {
      par ={url: "select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s=" + encodeURI(me.view.symbols) + "&f="+me.yahooDataReq+"&e=.csv'",
      };
      me.ds.resume(me.view.symbols, me.view.fixSymbols,true);
      console.log( "q="+me.view.symbols);
    } else {
      me.view.delay =  me.view.delay || 1000;
      me.ds = Ext.create('top.tools.DataSource', {
        keyIndex: 'Symbol',
        //infinity: false,
        fixSymbols : me.view.fixSymbols,
        symbols: me.view.symbols.length,
        delay: me.view.delay, //env=store://datatables.org/alltableswithkeys
        staticUrlPart: "?format=json",//&env=http://datatables.org/alltables.env",//&env=store%3A%2F%2Fdatatables.org%2Falltableswithkeys&",
        url: "select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s=" + encodeURI(me.view.symbols) + "&f="+me.yahooDataReq+"&e=.csv'",
        prepareValue: function(value, key) {
          //if (me.floatFields.indexOf(key) >= 0) {
          //  return value ? parseFloat(value) : '';
         // } else {
            return value;
         // }


        },
        dataExtractor: function (data) {

          var ar = [];
          Ext.each(data.row, function (val, ind) {
            var row = {}, colind = 0;
            Ext.each(me.forexFields, function (fld, coln) {

              if (!fld.external){
                var v = val['col' + colind];
                row[fld.name] = (v == "N/A" ? "" : v);
                colind++;
              } else {
                // row[fld.name] = "";
              }
            });


            ar.push(row);
          });

          return ar;
        }
      })
      function prepare(row){

      }
      me.ds.start(par, function(changes, isChanges, isAdd) {
          //  console.log('REEEEEEEEEEEEEEEEEEEEEEEESULT!!! %j', changes);
            var gridStore = me.tradeTiles.getStore();
            if (!isChanges) {
              //append external data - country
            //$TV  serverFilesService.fillCountry(changes);
              me.view.setLoading(false);
              me.cleared = false;

              //$$$store.loadData(changes, isAdd); //changes is array objects
              Ext.each(changes, function (row, ind) {

                if (row.security){
                  //FIX
                  var fixKey = row.security.server +'_'+ row.security.exchange +'_'+ row.Symbol;
                  var indRec = gridStore.findBy(function(r){
                    if (r.data.security || r.data.server){
                      var exc = r.data.security.exchange || r.data.exchange;
                      var ser = r.data.security.server || r.data.server;
                      return me.getFixKey(ser, exc, r.data.Symbol) == fixKey;
                    } else {
                      return false;
                    }
                  })
                } else {
                  //Yahoo
                  var indRec = gridStore.findBy(function(r){
                    return r.data.server  ?  false :
                    r.data.Symbol == row.Symbol;
                  })
                }
                delete row.id;
                var countries = CONTROLLER.serverFiles.getCountryPair(row.Name);
                row.CountryName1 = countries[0].replace(" ", "-");
                row.CountryName2 = countries[1].replace(" ", "-");

                me.populateTradeValues(row);
                if (me.view.isOneSymbol) {
                  me.view.up('window').setTitle(row.Name);
                }
                if(indRec >= 0) {
                  rec = gridStore.getAt(indRec);
                  rec.set(row);
                  me.refreshRecord(rec);
                } else {
                  gridStore.add(row);
                }
              })
         //     appendSector(changes);
            } else {
              Ext.each(changes, function (rowChange, ind) {
                var rowChanges = rowChange.data,   //rowChange : {data: [buy, new,old], row: EURUSD}
                    rec, cellInner, newDelta;
                var indRec = gridStore.findBy(function(r){
                  if (rowChange.row){
                    //Yahoo
                    return r.data.server  ?  false :
                    r.data.Symbol == rowChange.row;
                  } else {
                    //FIX
                    return r.data.security ? (
                    me.getFixKey(r.data.security.server, r.data.security.exchange,
                        r.data.Symbol) == rowChange.fixKey) : false;
                  }
                });

                if(indRec >= 0) {
                  rec = gridStore.getAt(indRec);
                }
              //$TV  rowNode = view.view.getNode(rec);
                if (rec) {
                  Ext.iterate(rowChanges, function (ar, i) {
                  var needPopulate = false;
                    if (ar[0] === 'Bid') {
                      newDelta =  ar[1] - ar[2];
                      rec.data[ar[0]] = ar[1];
                      rec.data.delta_Bid_changed = false;
                      if (rec.data.delta_Bid)
                        rec.data.delta_Bid_changed = rec.data.delta_Bid != newDelta;
                      else
                        rec.data.delta_Bid_changed =true;
                      rec.data.delta_Bid = newDelta;
                      needPopulate = true;
                    } else if (ar[0] === 'Ask') {
                      newDelta =  ar[1] - ar[2];
                      rec.data[ar[0]] = ar[1];
                      rec.data.delta_Ask_changed = false;
                      if (rec.data.delta_Ask)
                        rec.data.delta_Ask_changed = rec.data.delta_Ask != newDelta;
                      else {
                        rec.data.delta_Ask_changed =true;
                      }
                      rec.data.delta_Ask = newDelta;
                      needPopulate = true;
                    }

                    if (needPopulate) {
                      me.populateTradeValues(rec.data, true);
                      me.refreshRecord(rec);
                    }


                  });
                }
              });

            }
            return true;
          }
          /*function appendCallback(data){
            appendSector(data);
            data.country = serverFilesService.getCountry(data.Symbol)
            var datas = store.add(data);
            return _.find(datas,function(d) {
              return d.Symbol == data.Symbol;
            })
          }*/
      );
      me.ds.resume(me.view.symbols,me.view.fixSymbols, true);
    }

 //   me.setButtons(true);


  },

  lookupSymbolHandler:function (combo, record, eOpts) {
    if (record.data){
      var me = this,
          model = this.getViewModel(),
          symbols = this.view.symbols,
          symbol = record.data.symbol,
          gridStore = me.tradeTiles.getStore();
      if (record.data.group){
        var r = CONTROLLER.serverFiles.getData('groupItems', 'groupId', record.data.group);
        if (r && r.symbols) {
          this.setUrl(r.symbols);//, Ext.getCmp('openInNewTab').getValue());
        } else if (!r || !r.symbols) {
          Ext.MessageBox.show('Group is empty');
        }
      } else {
        if (record.data.security) {//it is FIX
          record.data.Symbol = record.data.Symbol || record.data.symbol;
          var fixKey = me.getFixKey(record.data.security.server, record.data.security.exchange, record.data.Symbol),
              indRec = gridStore.findBy(function(r){
                return r.data.security ?  (me.getFixKey(r.data.security.server,
                    r.data.security.exchange, r.data.Symbol) == fixKey) : false;
              })
          if (indRec >=0){
            var gridView = this.getView().down("grid").getView(),
                rec = gridStore.getAt(indRec);
            gridView.getSelectionModel().select(rec, false, false);
            Ext.fly(gridView.getNode(indRec)).scrollIntoView();
          } else {

            for (var k in me.mapToYahoo){
              record.data[me.mapToYahoo[k]] = record.data.security[k];
            }
            record.data.StockExchange = record.data.exchange;
            gridStore.add(record.data);
            if (!this.view.fixSymbols) {
              this.view.fixSymbols = [];
            }
            this.view.fixSymbols.push({Symbol: record.data.Symbol, server:record.data.security.server, exchange: record.data.security.exchange});
            this.setUrl();
          }
        } else  if (("+" + symbols).indexOf(symbol) < 0) {
          symbols += "+" + symbol;
          this.view.symbols = symbols;
          this.setUrl();
          this.setSizes(this.tradeTiles, this.tradeTiles.getWidth());
        } else {
          var rec = gridStore.findRecord("Symbol", symbol, false, false, true);
          if (rec) {//&& index < store.pageSize ){//&& index >= index1 && index < index2) {

            me.tradeTiles.select(rec);
           // Ext.fly(gridView.getNode(rowIndex)).scrollIntoView();
          }
        }
      }
      combo.clearValue();
    }
  },
  beforequeryLookupSymbol:function(plan){
    plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
    console.log('plan.query '+plan.query);

  },
  collapseLookupSymbolHandler: function(combo){
    combo.reset();
  },

  onShowWin: function() {
    if (this.hidden && this.ds) {
      this.ds.resume(this.view.symbols, this.view.fixSymbols);
    }
  },

  onHideWin: function() {
    if (this.ds){
      this.ds.stop();
    }
    this.hidden =true;

  },

  onCloseFunc:function () {
    this.stopped = true;
    if (this.ds){
      this.ds.stop();
    }
    /* var me = this, recs = me.tradeTiles.getStore().getData().items;
     if (me.taskRefresh) {
       Ext.TaskManager.stop(me.taskRefresh);
     }
     me.closing = true;
     _.each(recs, function(rec){
       console.log('UNSUBSCRIBE FROM_REALTIME_SYMBOL_DATA:'+rec.data.messageID);
       WINDOWSMNG.serverService.sendCommand("UNSUBSCRIBE_FROM_REALTIME_SYMBOL_DATA",{MessageID:rec.data.messageID});
     });
    */
    me.destroy();


  },

});
