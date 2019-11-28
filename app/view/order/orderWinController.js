Ext.define('top.view.order.orderWinController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.order-orderwin',
  requires: [
    'top.model.lvCombo',
    'top.model.CountriesModel',
    'Ext.form.FieldContainer'],

  setTitle: function () {
    var me = this,
       w = me.view.up('window');
    if (w) {
      w.setTitle(STRINGS.get(me.isTrade ? 'trade' : 'order'));
    }
  },
  orderService: Ext.create('top.service.OrderService'),

  afterRenderHandler: function (opts) {
    var me = this;
    var view = this.getView(),
       viewModel = this.getViewModel();
    Ext.apply(view, opts || {});
    me.record = view.record;
    me.isChange = !!view.order;
    me.isTrade = view.isTrade;
    me.isLookup = view.isLookup;
    me.isPS = view.isPS;
    me.setTitle();
    if (me.isLookup && !me.record) {
      me.lookupReference('symbolImg').hide();
      me.lookupReference('symbolName').hide();
      me.lookupReference('lookupSymbol').focus();
    } else {
      if (!me.isLookup) {
        me.lookupReference('lookupSymbol').hide();
      }
      me.lookupReference('symbolImg').show();
    }
    //me.lookupReference('lookupSymbol').getStore().getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/');

    if (view.priceColumnName != 'Bid' && view.priceColumnName != 'Ask') {
      view.priceColumnName = 'Bid';
    }
    me.priceColumnName = view.priceColumnName;
    if (me.isTrade) {
      me.lookupReference('orderState').hide();
      viewModel.set('labelOrderType', STRINGS.get("tradeType"));
      viewModel.set('type', '1');//set trade REGULAR
      me.lookupReference('exchange').hide();
      me.lookupReference('tifs_combo').hide();
      me.lookupReference('changeBtn').hide();
    } else {
      if (me.record && !me.record.security) {
        if (me.record.rawSecurity) {
          me.recordSecurity = me.record.rawSecurity;
        }
        CONTROLLER.fix.getSecurity(me.record.Symbol).then(
            function (securites) {
              if ( securites.length > 0) {
                me.record.rawSecurity = securites[0];
                me.recordSecurity = me.record.rawSecurity;
                viewModel.set('exchange', me.recordSecurity.server);
                fillForm();
              } else {
                me.getView().up('window').close();
                Ext.Msg.alert('Problem', 'Can\'t find security  for current symbol');
              }
            })
      } else {
        me.recordSecurity = me.record.security;
      }
      if (me.isChange) {
        me.record = {
          order: view.order,
          Symbol: view.order[55],
          TradeSide: view.order[54] == 1 ? 'B' : 'S',
          Volume: view.order[38],
          Price: view.order[44],
          portfolio: view.order[583]
        }
        me.lookupReference('orderState').setDisabled(true);
        me.lookupReference('orderType').setDisabled(true);
        me.lookupReference('tifs_combo').setDisabled(true);
        me.lookupReference('exchange').setDisabled(true);
        me.lookupReference('portfolios_combo').setDisabled(true);

        me.lookupReference('changeBtn').show();
        me.lookupReference('buyBtn').hide();
        me.lookupReference('sellBtn').hide();
        me.lookupReference('changeBtn').on('click', me.changeOrder, me);

        viewModel.set('type', view.order[40]);//view.order.TransactionType);
        viewModel.set('tif', view.order[59]);//view.order.TIF);
        viewModel.set('note', view.order.Note);
        viewModel.set('state', view.order[39]);
        viewModel.set('exchange', (view.order[56]));
      } else {
        me.lookupReference('changeBtn').hide();
        me.recordSecurity && viewModel.set('exchange',  me.recordSecurity.server);
        viewModel.set('type', '2');//set default market
      }

      viewModel.set('labelOrderType', STRINGS.get("orderType"));

      //      me.lookupReference('currency').hide().setDisabled(true);
    }

    viewModel.set('labelVolPrice', STRINGS.get("volPrice"));
    viewModel.set('labelOrderState', STRINGS.get("orderState"));
    viewModel.set('labelTIF', STRINGS.get("tif"));
    viewModel.set('labelPortfolio', STRINGS.get("portfolio"));
    viewModel.set('labelValidTill', STRINGS.get("validTill"));
    viewModel.set('labelNote', STRINGS.get("note"));
    viewModel.set('labelBuy', STRINGS.get("buy"));
    viewModel.set('labelSell', STRINGS.get("sell"));
    viewModel.set('labelChange', STRINGS.get(typeof me.view.isChange == 'undefined' ? "change" :
       view.order.TradeSide == "B" ? "buy" : "sell"));

    me.lookupReference('buyBtn').on('click', me.sendOrderBuy, me);
    me.lookupReference('sellBtn').on('click', me.sendOrderSell, me);
    me.lookupReference('fee').hide();

    if (view.record || view.order ) {
      var symbolPart = view.record ? view.record.Symbol : view.order.Symbol;
      if (symbolPart) {
        symbolPart = symbolPart.split(':').shift();
      }
      var imgSrc = 'Images/Logos/' + symbolPart + '.png';
      var img = new Image();
      img.src = imgSrc;
      img.onload = function () {
        me.lookupReference('symbolImg').getEl().set({src: imgSrc});
        me.lookupReference('symbolImg').show();
      };

      (me.isTrade || me.recordSecurity) && fillForm();
    }

    function toLabelValue(obj) {
      var rez = [];
      for (var p in obj) {
        rez.push({label: obj[p], value: p});
      }
      return rez;
    }


    function toN(v) {
      return v || '';
    }

    function fillFormTitle(sl, visible, types) {
      sl.setVisible(visible);
      if (visible) {
        sl.setValue("<table width='100%' border='1' cellspacing='0' cellpadding='3' style='font-weight: bold; margin-bottom:5px; margin-top:5px'><tr><td align='center' width='33%'>Bid:" + toN(me.record.Bid) + "</td><td  align='center' width='33%'> Ask:" + toN(me.record.Ask) + "</td><td align='center'> Last:" + toN(me.record.Last) + '</td></tr></table>');
        $("#ow_price-inputEl").val(me.priceColumnName ? me.record[me.priceColumnName] :
           me.isSell ? me.record.Bid : me.record.Ask);
      }
      me.lookupReference('symbolName').setValue('<b>' + me.record.Symbol + '</b>');//&nbsp;&nbsp;&nbsp;' + me.record.Name);
      me.lookupReference('orderType').setStore(me.createStore(types));
    }

    function fillForm() {
      if (me.isPS) {
        CONTROLLER.getPSService().init(doFill);
        me.lookupReference('fee').show();
      } else {
        CONTROLLER.fix.getSecurity(me.record.Symbol).then(function (secs) {
          var symbolExchanges = secs;
          if (symbolExchanges.length > 0) {
            me.lookupReference('exchange').setStore(me.createStore(symbolExchanges));
            doFill();
          } else {
            Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange.');
          }
        });
        me.lookupReference('tifs_combo').setStore(me.createStore(viewModel.data.tifs));


      }

      function doFill() {
        var sl = Ext.getCmp('symbolABL');
        sl.setFieldStyle({paddingRight: '10px', marginBottom: '5px'});
        if (me.isTrade) {
          var tradeTypes = CONTROLLER.getPSService().trade_types.map(function (tt) {
            return {label: tt.name, value: tt.id}
          });
          fillFormTitle(sl, true, tradeTypes);

          $("#fee").val(2);
        } else {
          if (!me.isChange) {
            fillFormTitle(sl, true, viewModel.data.orderTypes);
            me.lookupReference('orderState').setStore(me.createStore(viewModel.data.orderStates));
          } else {
            me.lookupReference('orderState').setStore(me.createStore(toLabelValue(viewModel.data.transactionStates)));
            fillFormTitle(sl, false, viewModel.data.orderTypes);
            //sl.setVisible(false);
            me.lookupReference('symbolName').setValue('<b>' + me.record.Symbol + '</b>&nbsp;&nbsp;&nbsp;');
          }


        }
        var portfolios = CONTROLLER.getPSService().portfolios
            .filter(function (p) {
              return p.type == 1
            })
            .map(function (tt) {
              return {label: tt.name, value: tt.portfolio_id, currency: tt.currency}
            });
        me.lookupReference('portfolios_combo').setStore(me.createStore(portfolios));
        viewModel.set('portfolio', me.isChange ? me.record.portfolio :  SETTINGS.portfolio.defaultPortfolio || portfolios[0].value);

        me.setVolPrice();

        $("#ow_vol-inputEl").css("text-align", "right");
        $("#ow_price-inputEl").css("text-align", "right");
        $("#fee-inputEl").css("text-align", "right");
        $("#fee-inputEl").number(true, 2);
        $("#ow_vol-inputEl").number(true, 2);
        $("#ow_price-inputEl").number(true, me.record && me.record.PricePrecision ? me.record.PricePrecision : 2);
        //   $("#ow_vol-inputEl").focus();
      }
    }
  },


  createStore: function (data) {
    // The data store holding the states; shared by each of the ComboBox examples below
    return Ext.create('Ext.data.Store', {
      autoDestroy: true,
      model: 'top.model.lvCombo',
      data: data
    });
  },

  sendOrder: function (buyOrSell) {
    this.send(buyOrSell);
  },

  send: function (buyOrSell) {
    var me = this,
       viewModel = me.getViewModel(),
        formData = {},
       dt = new Date();

    var portfolio = me.lookupReference('portfolios_combo').selection.data;
    if (!portfolio) {
      Ext.Msg.alert('Problem', 'Portfolio info unknown');
    }

      if (me.isPS) {
      var portfolio = me.lookupReference('portfolios_combo').selection.data;
      formData = {
          buyOrSell: buyOrSell,
          portfolioId:portfolio.value,
          type: me.lookupReference('orderType').getValue(),
          side: buyOrSell,
          price: $("#ow_price-inputEl").val(),
          volume: $("#ow_vol-inputEl").val(),
          fee: $("#fee").val()
        };

    } else {

        formData = {
          price: $("#ow_price-inputEl").val(),
          volume: $("#ow_vol-inputEl").val(),
          note: me.lookupReference('note').getValue(),
          portfolioId:portfolio.value,
        };
      if (!me.isChange) {
        var exs = viewModel.get('exchange'),
           secObj = me.lookupReference('exchange').selection.data ||
              me.recordSecurity;
        if (secObj.exchange && me.recordSecurity && !secObj.server) {//default pair exs server
          secObj = me.lookupReference('exchange').store.data.findBy(function (item) {
            return item.data.server == secObj.exchange;
          });
          if (!secObj) {
            Ext.Msg.alert('Problem', 'Can\'t find security  for current symbol');
          } else if (secObj.data) {
            secObj = secObj.data;
          }
        }
        if (!me.recordSecurity && !secObj[22] && !secObj[48]) {
          secObj = me.lookupReference('exchange').store.data.findBy(function (item) {
            return item.data.server == secObj.exchange;
          });
          if (!secObj) {
            Ext.Msg.alert('Problem', 'Please select Security  for current symbol');
            return;
          }
        }
        if (!(secObj && secObj[22] && secObj[48])) {
          Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
          return
        }
        formData.secObj = secObj;
        formData.tif = viewModel.get('tif');//59
        formData.type = viewModel.get('type');
        formData.buyOrSell = buyOrSell;
        formData.note = me.lookupReference('note').getValue();


      }
    }
    me.orderService.send(me.isPS,me.isChange, formData, me.record, me.record.order)
        .then(
            function(data){
              if (me.isPS) {
                if (Array.isArray(data)) {
                  CONTROLLER.showNotification('', 'Trade', '<b>Order was sent successfully</b>', 3000);
                  me.getView().up('window').close();
                } else {
                  CONTROLLER.showNotification('', 'Problem', 'Order is not sended\n ' + top.tools.Util.getAttr('msg',data));
                }
              } else {
                me.getView().up('window').close();
              }
            },
            function(errAr){
              CONTROLLER.showNotification(errAr[0], errAr[1], errAr[2], 5000);
            })
  },

  /*
   > 20160526-12:36:53.203 : 8=FIX.4.29=7635=A52=20160526-12:36:53.17249=q156=EXECUTOR 34=1 90=098=0108=30141=Y10=026
   20160526-12:36:53.236 : 8=FIX.4.29=7135=A 34=1 49=EXECUTOR52=20160526-12:36:53.22956=q198=0108=30141=Y10=065
   > 20160526-12:36:53.242 : 8=FIX.4.29=10435=D52=20160526-12:36:53.17249=q156=EXECUTOR 34=2 11=1_4_2621=138=940=244=14.4454=155=WWW59=010=222
   20160526-12:36:53.252 : 8=FIX.4.29=10135=3 34=2 49=EXECUTOR52=20160526-12:36:53.25256=q145=258=Required tag missing371=60372=D373=110=184
   20160526-12:37:23.255 : 8=FIX.4.29=5335=0 34=3 49=EXECUTOR52=20160526-12:37:23.25556=q110=233
   20160526-12:37:29.256 : 8=FIX.4.29=6235=1 34=4 49=EXECUTOR52=20160526-12:37:29.25656=q1112=TEST10=004

   */

  setVolPrice: function () {
    var me = this;
    var view = this.getView();
    if (view.order) {
      $("#ow_vol-inputEl").val(view.order[38]);//.Volume);
      $("#ow_price-inputEl").val(view.order[44]);//.Price);
    } else {
      //$("#ow_vol-inputEl").maskMoney('mask',0);
      $("#ow_price-inputEl").val(me.priceColumnName ? me.record[me.priceColumnName] : me.isSell ? me.record.Bid : me.record.Ask);
      $("#ow_vol-inputEl").val(me.record.volume || SETTINGS.general.defaultVolume);

    }
  },

  sendOrderSell: function () {
    // if(this.isTrade){
    //     this.sendTrade("S");
    // } else {
    this.sendOrder("S");
    // }
  },

  sendOrderBuy: function () {
    //  if(this.isTrade){
    //      this.sendTrade("B");
    // } else {
    this.sendOrder("B");
    //}
  },

  changeOrder: function () {
    this.sendOrder();
  },

  beforequeryLookupSymbol: function() {
    if ( this.lookupReference('lookupSymbol')) {
      this.lookupReference('lookupSymbol').getStore().useGroups = false;
      this.lookupReference('symbolImg').hide();
      this.lookupReference('symbolImg').getEl().set({src: ''});
    }
  },


  lookupSymbolHandler: function (combo, record, eOpts) {
    var me = this;
    if (record.data) {
      var opts;
      if (!!record.data.security) {
        record.data.Symbol = record.data.symbol;
           opts = {
             Symbol: record.data.symbol,
             record: record.data,
             isTrade: false,
           }
      } else {
        if (SETTINGS.portfolioServer) {
          record.data.Symbol = record.data.symbol;
          //try to use PS
            opts =  {
               isTrade: true,
               isPS:true,
               Symbol: record.data.symbol,
               record: record.data,
              }
        } else {
          Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
        }

      }
      if (opts) {
        me.afterRenderHandler(opts)
      }
    }
  },

})
