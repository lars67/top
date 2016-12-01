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
    var s = [];
    me.tradeTiles.getStore().each (function(m) {
      s.push(m.data.Symbol)
    })
    return this.view.getSnapshot(
        {
            symbols : s.join('+'),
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
    me.lastDeletedSymbol = '';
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
              var ar = me.view.symbols.split('+'),
                  ind = ar.indexOf(me.contextRecordData.data.Symbol);
              if (ind>=0) {
                ar.splice(ind, 1);
                me.view.symbols = ar.join('+');
                me.blockChanges = true;
                store.remove(me.contextRecordData);
                me.lastDeletedSymbol = me.contextRecordData.data.Symbol;
                me.ds.spliceUrl(me.contextRecordData.data.Symbol,
                    "select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s=" + encodeURI(me.view.symbols) + "&f="+me.yahooDataReq+"&e=.csv'");
                //  me.setSizes(me.tradeTiles, me.tradeTiles.getWidth());
                me.blockChanges = false;
              }
            }

        })
      ]
    })

  },
  initViewModel: function(viewModel) {
    viewModel.set("labelSearchSymbol", STRINGS.get('searchSymbol'));
    viewModel.set("labelArmed", STRINGS.get('armed'));
  },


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
    var b = obj.Bid, a = obj.Ask;
    if (b !== undefined && a !== undefined) {
      var precLen = Math.max(b.split('.').pop().length, a.split('.').pop().length);
      devide(b, 'Bid', obj, precLen);
      devide(a, 'Ask', obj, precLen);
      obj.Spread = (parseInt(obj.AskCenter) - parseInt(obj.BidCenter)) || 0;
    }else {
        obj.Spread = '';
        setColor = false;
        obj.BidLeft = '';
        obj.BidCenter = '';
        obj.BidRight = '';
        obj.AskLeft = '';
        obj.AskCenter = '';
        obj.AskRight = '';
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

    function operation(e, eventOwner, oper){
      var r = me.tradeTiles.getRecord(e.target.parentElement.parentElement.parentNode);
      e.stopEvent();
      if (r) {
        CONTROLLER.fix.getSecurity(r.data.Symbol).then(function (secs) {
          if (secs && secs.length > 0) {

        var sec = secs[0],
            volume = Ext.fly(Ext.get(e.target.parentElement).query('input')[0]).getValue(),
            dt = new Date();
        me.nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
        me.nord++;
        localStorage[WINDOWSMNG.wsname + 'nord'] = me.nord;
        me.sendedNord = me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate();
        var msg = {
          35: 'D',
          55: r.data.Symbol,//55
          11: me.sendedNord,
          54: oper,//54
          59: 0,//viewModel.get('tif'),//59
          40: 2,//viewModel.get('type'),//40
          60: top.service.FixWSClient.getUTCTimeStamp(),
          44: oper == 1 ? r.data.Bid : r.data.Ask,
          15: sec[15],//'EUR',
          22: sec[22],//4,
          48: sec[48],//'NL0000238301',
          100: sec.exchange,//exs,//'XTRA',
          528: 'A',
          38: volume.replace(/,/g, ''),

        }
            var fix = CONTROLLER.fix.getSession(sec.server);
            if(fix && fix.connected) {
              blinking(eventOwner);
              fix.send(msg);

            } else {
              CONTROLLER.showNotification('', 'FIX Server ' + fix.sessionName, 'Error in connection establishment', 5000)
            }

        } else {
          Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
          callback()
        }
      });
    }

    }
    function buyClick(e, eventOwner, t) {
      operation(e, eventOwner, 1);
    }

    function sellClick(e, eventOwner, t) {
      operation(e, eventOwner, 2);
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
    console.log('curWidth='+curWidth);
    var cbw = Math.floor((curWidth - 16 - 8 - 160) / 2) * 2;
    if (this.view.isOneSymbol){
      curWidth+=6;
    }
      Ext.each(Ext.select('#' + view.id + ' div.tt-item').elements, function (el, index) {
        Ext.get(el).setWidth(curWidth);
      });

      Ext.each(Ext.select('#' + view.id + ' div.tt-item .tt-header').elements, function (el, index) {
        Ext.get(el).setWidth(curWidth - 16 - 8);
      });
      Ext.each(Ext.select('#' + view.id + ' div.tt-item .tt-header .tt-header-text').elements, function (el, index) {
        Ext.get(el).setWidth((curWidth - 16 - 8) / 2);
      });


      Ext.each(Ext.select('#' + view.id + ' div.tt-item .tt-body-holder').elements, function (el, index) {
        Ext.get(el).setWidth(curWidth - 16 - 8);
      });

      Ext.each(Ext.select('#' + view.id + ' div.tt-item .tt-body-holder .tt-body').elements, function (el, index) {
        Ext.get(el).setWidth(curWidth - 16 - 8);
      });

      Ext.each(Ext.select('#' + view.id + ' div.tt-item  .tt-body-holder .tt-body .tt-button-operation').elements, function (el, index) {
        Ext.get(el).setWidth((curWidth - 24) / 2 - 8);
      });

      Ext.each(Ext.select('#' + view.id + ' div.tt-item .tt-body-holder .tt-header-select-editable').elements, function (el, index) {
        var e = Ext.get(el);
        if (e) e.setWidth(cbw);
      });


      Ext.each(Ext.select('#' + view.id + ' div.tt-item  .tt-body-holder input').elements, function (el, index) {
        Ext.get(el).setWidth(cbw - 20);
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

      if (data.placeHolder) {
        Ext.fly(ftt.query('.tt-body-holder')[0]).setStyle('display', 'none');
        Ext.fly(ftt.query('.tt-header')[0]).setStyle('display', 'none');
      } else {
        setNodeColor(ftt, 'left', data.LeftColor);
        setNodeColor(ftt, 'right', data.RightColor);
        Ext.fly(body.query('.tt-dir-left')[0]).removeCls(['tt-arrow-up', 'tt-arrow-down']).addCls('tt-arrow-' + data.LeftDir);
        Ext.fly(body.query('.tt-dir-right')[0]).removeCls(['tt-arrow-up', 'tt-arrow-down']).addCls('tt-arrow-' + data.RightDir);
        setTextNode(body, '.tt-spread-text', data.Spread);
      }
    } else {
      console.log('!!el=null');
    }

  },

  resizeHandler:function(view, width, height, oldWidth, oldHeight, eOpts ){
    var minItemWidth = 250,
        optItemWidth = 300,
        maxItemWidth = 350,
        widthActual = view.getWidth();
    var viewElements = Ext.select('#'+ view.id+' div.tt-item').elements;
    if (!viewElements || viewElements.length <= 0 ){
      return;
    }
    console.log('resizeHandler:' +width+', '+height+' ,'+ oldWidth+','+ oldHeight);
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
    this.curWidth = curWidth;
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
        /*v.dragZone =*/
        Ext.create('Ext.dd.DragZone', v.getEl(), {
          ddGroup: 'forexDD',
          getDragData: function (e) {
            var sourceEl = e.getTarget(v.itemSelector, 10);
            if (sourceEl && e.target.nodeName !== 'SELECT' && e.target.nodeName !== 'INPUT') {
              //  sourceEl.draggable =true;
              d = sourceEl.cloneNode(true);
              d.id = Ext.id();
              var dddata =
                /*v.dragData = */{
                ddel: d,
                //single: true,
                sourceEl: sourceEl,
                repairXY: Ext.fly(sourceEl).getXY(),
                draggedRecord: v.getRecord(sourceEl).data,
                clientWidth: sourceEl.clientWidth,
                clientHeight: sourceEl.clientHeight,
                dragIndex : me.tradeTiles.store.indexOf(v.getRecord(sourceEl))
              }
              return dddata;
            }
          },
          getRepairXY: function () {
            return this.dragData.repairXY;
          }
        })

        Ext.create('Ext.dd.DropZone', v.getEl(), {
          ddGroup: 'forexDD',
          getTargetFromEvent: function (e) {
            var sourceEl = e.getTarget(v.itemSelector, 10);
            return sourceEl;
          },
          notifyOut: function (dd) {
            if (me.droppedItem) {
              me.tradeTiles.store.removeAt(me.droppedItemIndex);
              me.droppedItem = null;
              me.droppedItemIndex = -1;
              console.log('nodeOut');
              me.populateTradeValues(dd.dragData.draggedRecord, true);
              me.refreshRecord(me.tradeTiles.store.insert(dd.dragData.dragIndex, dd.dragData.draggedRecord)[0]);

            }
          },
          onNodeOver: function (target, dd, e, data) {
            var recOver = me.tradeTiles.getRecord(target);
            if (recOver && recOver.data.Symbol != dd.dragData.draggedRecord.Symbol) {
              var ind = me.tradeTiles.store.indexOf(recOver);
              if (ind >= 0 && me.droppedItemIndex != ind) {
                if (me.droppedItem) {
                  me.tradeTiles.store.removeAt(me.droppedItemIndex);
                  me.droppedItem = null;
                } else {
                  me.tradeTiles.store.removeAt(dd.dragData.dragIndex);
                }

                me.droppedItem = {Name: 'Drop', Symbol: '', placeHolder: true};
                me.droppedItemIndex = ind;
                var rec = me.tradeTiles.store.insert(ind, me.droppedItem);
                Ext.fly(me.tradeTiles.getNode(rec[0])).setWidth(me.curWidth);
                me.refreshRecord(rec[0]);
              }
              return Ext.dd.DropZone.prototype.dropAllowed;
            } else {
              return Ext.dd.DropZone.prototype.dropNotAllowed;

            }
          },
          onNodeDrop: function (target, dd, e, data) {
            // Ext.Msg.alert('Drop gesture', 'Dropped Record id ' + data.draggedRecord.id +
            //    ' on Record id ' + r.id);
            var recOver = me.tradeTiles.getRecord(target);
          //  if (recOver && recOver.data.Symbol != dd.dragData.draggedRecord.Symbol) {
              var indOld = me.tradeTiles.store.indexOf(dd.dragData.draggedRecord);
              if (me.droppedItemIndex >= 0 && indOld != me.droppedItemIndex) {
                if (me.droppedItem) {
                  me.tradeTiles.store.removeAt(me.droppedItemIndex);
                  me.droppedItem = null;
                }
                var rec = me.tradeTiles.store.insert(me.droppedItemIndex, dd.dragData.draggedRecord);
                Ext.fly(me.tradeTiles.getNode(rec[0])).setWidth(me.curWidth);
                me.populateTradeValues(rec[0].data, true);
                me.refreshRecord(rec[0]);
              }
              return true;
            /*} else {
              if (me.droppedItem) {
                me.tradeTiles.store.removeAt(me.droppedItemIndex);
                me.droppedItem = null;
              }
            }*/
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
                if (!me.blockChanges) {
                  me.populateTradeValues(row, true);
                  if (me.view.isOneSymbol) {
                    me.view.up('window').setTitle(row.Name);
                  }
                  if(indRec >= 0) {
                    rec = gridStore.getAt(indRec);
                    rec.set(row);
                    me.refreshRecord(rec);
                  } else if (row.Symbol!= me.lastDeletedSymbol){
                   gridStore.add(row);
                  }
                }
              })
              me.setSizes(me.tradeTiles,me.curWidth);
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

                    if (needPopulate && !me.blockChanges) {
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
          tileStore = me.tradeTiles.getStore();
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
              indRec = tileStore.findBy(function(r){
                return r.data.security ?  (me.getFixKey(r.data.security.server,
                    r.data.security.exchange, r.data.Symbol) == fixKey) : false;
              })
          if (indRec >=0){
            var gridView = this.getView().down("grid").getView(),
                rec = tileStore.getAt(indRec);
            gridView.getSelectionModel().select(rec, false, false);
            Ext.fly(gridView.getNode(indRec)).scrollIntoView();
          } else {

            for (var k in me.mapToYahoo){
              record.data[me.mapToYahoo[k]] = record.data.security[k];
            }
            record.data.StockExchange = record.data.exchange;
            tileStore.add(record.data);
            if (!this.view.fixSymbols) {
              this.view.fixSymbols = [];
            }
            this.view.fixSymbols.push({Symbol: record.data.Symbol, server:record.data.security.server, exchange: record.data.security.exchange});
            this.setUrl();
          }
        } else  if (("+" + symbols).indexOf(symbol) < 0) {
          symbols += "+" + symbol;
          this.view.symbols = symbols;
         // this.blockChanges = true;
          var countries = CONTROLLER.serverFiles.getCountryPair(record.data.name);
          var rec = {Symbol:symbol,
            Name: record.data.name,
            CountryName1: countries[0].replace(" ", "-"),
            CountryName2: countries[1].replace(" ", "-")
          };
          var added = tileStore.add(rec);
          Ext.fly(me.tradeTiles.getNode(added[0])).setWidth(me.curWidth);
          me.populateTradeValues(added[0].data, true);
          me.refreshRecord(added[0]);
          //this.setUrl();
          //this.setSizes(this.tradeTiles, this.tradeTiles.getWidth());*/
          me.ds.appendUrl(symbol,
              "select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s=" + encodeURI(me.view.symbols) + "&f="+me.yahooDataReq+"&e=.csv'");

          //this.blockChanges = false;
        } else {
          var rec = tileStore.findRecord("Symbol", symbol, false, false, true);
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
