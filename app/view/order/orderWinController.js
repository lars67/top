Ext.define('top.view.order.orderWinController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.order-orderwin',
    requires: [
        'top.model.lvCombo',
        'top.model.CountriesModel',
        'Ext.form.FieldContainer'],


    init: function () {
        console.log('Init');


    },

    beforeRenderHandler: function () {
        console.log('beforeRenderHandler');

    },

    renderHandler: function () {
        console.log('renderHandler');

    },

    afterRenderHandler: function () {

        var me = this;
        var view = this.getView(),
            viewModel = this.getViewModel();
        //   me.serverService = view.serverService;
        me.record = view.record;
        me.isChange = !!view.order;
        me.isTrade = view.isTrade;
        if (view.priceColumnName != 'Bid' && view.priceColumnName != 'Ask') {
            view.priceColumnName = 'Bid';
        }
        me.priceColumnName = view.priceColumnName;
        if (me.isTrade) {

            me.lookupReference('orderState').hide();
            // me.lookupReference('tifs_combo').hide();
            //me.lookupReference('validTill').hide();
               viewModel.set('labelOrderType', STRINGS.get("tradeType"));
            viewModel.set('type', '1');//set trade REGULAR
            me.lookupReference('exchange').hide();
        } else {
            if (me.isChange) {
                me.record = {
                    order: view.order,
                    Symbol : view.order[55],
                    TradeSide: view.order[54] == 1 ? 'B' : 'S',
                    Volume:view.order[38],
                    Price:view.order[44]
                }
                me.lookupReference('orderState').setDisabled(true);
                me.lookupReference('orderType').setDisabled(true);
                me.lookupReference('tifs_combo').setDisabled(true);
                me.lookupReference('exchange').setDisabled(true);

                me.lookupReference('changeBtn').show();
                me.lookupReference('buyBtn').hide();
                me.lookupReference('sellBtn').hide();

                viewModel.set('type', view.order[40]);//view.order.TransactionType);
                viewModel.set('tif', view.order[59]);//view.order.TIF);
                viewModel.set('note', view.order.Note);
                viewModel.set('state', view.order[39]);
                viewModel.set('exchange',(view.order[100] || view.order[30]) +' '+view.order.server);
            } else {
                var exs = me.record.StockExchange;
                if (!exs && me.record.security){
                    exs = me.record.security.exchange;
                }
                viewModel.set('exchange', exs+' '+ me.record.security.server);
                viewModel.set('type', '1');//set default market
            }
            viewModel.set('labelOrderType', STRINGS.get("orderType"));

            //      me.lookupReference('currency').hide().setDisabled(true);
        }

        viewModel.set('labelVolPrice', STRINGS.get("volPrice"));
        viewModel.set('labelOrderState', STRINGS.get("orderState"));
        viewModel.set('labelTIF', STRINGS.get("tif"));
        viewModel.set('labelValidTill', STRINGS.get("validTill"));
        viewModel.set('labelNote', STRINGS.get("note"));
        viewModel.set('labelBuy', STRINGS.get("buy"));
        viewModel.set('labelSell', STRINGS.get("sell"));
        viewModel.set('labelChange', STRINGS.get(typeof me.view.isChange == 'undefined' ? "change" :
            view.order.TradeSide == "B" ? "buy" : "sell"));

        me.lookupReference('buyBtn').on('click', me.sendOrderBuy, me);
        me.lookupReference('sellBtn').on('click', me.sendOrderSell, me);
        me.lookupReference('fee').hide();




        var imgSrc = 'Images/Logos/' + (view.record ? view.record.Symbol : view.order.Symbol) + '.png';
        var img = new Image();
        var isTryLoadImage = false;
        img.src = imgSrc;
        img.onload = function () {
            me.lookupReference('symbolImg').getEl().set({src: imgSrc});
            //Ext.getCmp('symbolImg').getEl().fadeIn();
        };
        img.onerror = function () {
            if (isTryLoadImage) return;
            //	me.lookupReference('symbolImg').getEl().set({src:'resources/images/camerontec140x40.png'});
            isTryLoadImage = true;
        };


        function toLabelValue(obj) {
            var rez = [];
            for (var p in obj) {
                rez.push({label: obj[p], value: p});
            }
            return rez;
        }
        fillForm();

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
            if (me.view.isPS) {
                CONTROLLER.getPSService().init(doFill);
                me.lookupReference('fee').show();
            } else {
                CONTROLLER.fix.getSecurity(me.record.Symbol).then(function (secs) {
                    var symbolExchanges = secs;
                    if (symbolExchanges.length > 0) {
                        me.lookupReference('exchange').setStore(me.createStore(symbolExchanges));
                        doFill();
                    } else {
                        Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
                    }
                });
                me.lookupReference('tifs_combo').setStore(me.createStore(viewModel.data.tifs));


            }

            function doFill() {
                var sl = Ext.getCmp('symbolABL');
                sl.setFieldStyle({paddingRight: '10px', marginBottom: '5px'});
                if (me.isTrade) {
                    var tradeTypes  = CONTROLLER.getPSService().trade_types.map(function(tt){
                        return {label: tt.name, value: tt.id}
                    });
                   fillFormTitle(sl, true, tradeTypes);
                    var portfolios  = CONTROLLER.getPSService().portfolios
                        .filter(function(p) {return p.type == 1})
                        .map(function(tt){
                        return {label: tt.name, value: tt.portfolio_id, currency:tt.currency }
                    });
                    me.lookupReference('tifs_combo').setStore(me.createStore(portfolios));
                    viewModel.set('tif',  SETTINGS.portfolio.defaultPortfolio || portfolios[0].value);
                    viewModel.set('labelTIF', 'Portfolio');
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

                me.setVolPrice();
                /* Radarlite.Util.loadCombo({command:'LOAD_PORTFOLIOS', params:{Client:"ALLFRIENDS"}},
                 me.lookupReference('portfolios'), localStorage.rl_lastPortfolio);
                 */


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
            dt = new Date();
        if (me.view.isPS) {
            var portfolio = me.lookupReference('tifs_combo').selection.data;
            /*var portfolio = CONTROLLER.getPSService().portfolios.find(function(p) {
                return p.portfolio_id == 38;
            })*/
            if (portfolio) {
                localStorage.top_lastOrderPortfolioId = portfolio.value;
                CONTROLLER.getPSService().sendCommand('Add_TRADE', {
                    PORTFOLIO_ID: portfolio.value,
                    TYPE: me.lookupReference('orderType').getValue(),
                    SYMBOL: me.record.Symbol,
                    CURRENCY: me.record.Currency || 'USD',// || portfolio.currency,
                    SIDE: buyOrSell,
                    PRICE: $("#ow_price-inputEl").val(),
                    VOLUME: $("#ow_vol-inputEl").val(),
                    FEE: $("#fee").val()
                }, {
                    one: true,
                    handler: function (data, id, rez) {
                        if (Array.isArray(data)) {
                          CONTROLLER.showNotification('' ,'Trade', '<b>Order was sent successfully</b>',  3000);
                          me.getView().up('window').close();
                        } else {
                          Ext.Msg.alert('Problem', 'Order is not sended '+ rez);
                        }
                    }
                });
            } else {
                Ext.Msg.alert('Problem', 'Portfolio info unknown');
            }
            } else {


            console.log('$$$ send. ');
            me.nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
            me.nord++;
            localStorage[WINDOWSMNG.wsname + 'nord'] = me.nord;
            if (me.isChange) {
                doUpdate(me.view.order);
            } else {
                var exs = viewModel.get('exchange'),
                    secObj = me.lookupReference('exchange').selection.data ||
                        me.record.security;
                if (secObj.exchange && me.record.security && !secObj.server) {//default pair exs server
                    secObj = me.lookupReference('exchange').store.data.findBy(function (item) {
                        return item.data.exchange + ' ' + item.data.server == secObj.exchange;
                    });
                    if (!secObj) {
                        Ext.Msg.alert('Problem', 'Can\'t find security  for current symbol');
                    } else if (secObj.data) {
                        secObj = secObj.data;
                    }
                }
                if (!me.record.security && !secObj[22] && !secObj[48]) {
                    secObj = me.lookupReference('exchange').store.data.findBy(function (item) {
                        return item.data.exchange == secObj.exchange;
                    });
                    if (!secObj) {
                        Ext.Msg.alert('Problem', 'Please select Security  for current symbol');
                        return;
                    }
                }
                if (secObj && secObj[22] && secObj[48]) {
                    doSend(secObj);
                } else {
                    Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
                }
            }
        }

        function doSend(sec) {
            var msg = {
                35: 'D',
                //   21:viewModel.get('handlInst'),//21
                55: me.record.Symbol,//55
                11: me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
                54: buyOrSell == 'B' ? 1 : 2,//54
                59: viewModel.get('tif'),//59
                40: viewModel.get('type'),//40
                60: top.service.FixWSClient.getUTCTimeStamp(),
                44: $("#ow_price-inputEl").val(),//44
                15: sec[15],//'EUR',
                22: sec[22],//4,
                48: sec[48],//'NL0000238301',
                100: sec.exchange,//exs,//'XTRA',
                528: 'A',
                 //   386:0,
                //    110:0,
                //    111:0,
                38: $("#ow_vol-inputEl").val()//38,

            }
            var fix = CONTROLLER.fix.getSession(secObj.server);
            if(fix && fix.connected) {
                fix.send(msg);
                me.getView().up('window').close();
            } else {
                CONTROLLER.showNotification('', 'FIX Server ' + fix.sessionName, 'Error in connection establishment', 5000)
            }
        }

        function doUpdate(order) {
               var  msg = {
                        35: 'G',
                        11: me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
                        15: order[15],
                        22: order[22],
                        40: order[40],
                        41: order[11],
                        48: order[48],
                        54: order[54],
                        55: order[55],
                        60: top.service.FixWSClient.getUTCTimeStamp(),
                        100: order[30],
                        //59: viewModel.get('tif'),//59

                        44: $("#ow_price-inputEl").val(),//44
                        38: $("#ow_vol-inputEl").val()//38,

                    };
            var fixWS = CONTROLLER.fix.getSession({senderCompID: order[56], targetCompID: order[49]});//inverse 49 56
            if(fixWS) {
                if(fixWS.connected) {
                    fixWS.send(msg);
                    me.getView().up('window').close();
                } else {
                    CONTROLLER.showNotification('', 'FIX Server '+fixWS.sessionName, 'Error in connection establishment', 5000);
                }
            } else {
                CONTROLLER.showNotification('', 'FIX Server', 'Can\'t find FIX server', 5000);
            }
        }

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
    }
})