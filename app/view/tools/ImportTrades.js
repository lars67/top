Ext.define('top.view.tools.ImportTrades', {
    extend: 'Ext.window.Window',
    title: 'Import Trades from file',
    bodyPadding: 5,
    scrollable: false,
    closable: true,
    layout: 'fit',
    width: 320,
    height: 170,

    sendTrade: function (record, portfolio_id, currency) {
        var isShort = record.Side === 'SHORT'
        trades = [{side: isShort ? 'S' : 'B', price: record['Avg Price Open'], volume: record['Qty Open'], data:record['Open Time ET']},
            {side: isShort ? 'B' : 'S', price: record['Avg Price Closed'], volume: record['Qty Closed'], data:record['Closed Time ET']}];
        for (var i = 0; i < 2; i++) {
            CONTROLLER.getPSService().sendCommand('Add_TRADE', {
                PORTFOLIO_ID: portfolio_id,
                TYPE: 1,
                SYMBOL: record.Symbol,
                CURRENCY: 'USD',
                SIDE: trades[i].side,
                PRICE: trades[i].price,
                VOLUME: trades[i].volume,
                TRADE_TIME: trades[i].date,
                FEE: 2
            }, {
                one: true,
                handler: function (data, id, rez) {
                    if (Array.isArray(data)) {
                        CONTROLLER.showNotification('', 'Trade', '<b>Order was sent successfully</b>', 3000);
                    }
                }
            });
        }
    },

    prepareCommandPair: function (record, portfolio_id, currency) {
        var isShort = record.Side === 'SHORT'
        trades = [{side: isShort ? 'S' : 'B', price: record['Avg Price Open'], volume: record['Qty Open'], data:record['Open Time ET']},
            {side: isShort ? 'B' : 'S', price: record['Avg Price Closed'], volume: record['Qty Closed'], data:record['Closed Time ET']}];
        var commands = [];
        for (var i = 0; i < 2; i++) {
            commands.push({command:'Add_TRADE', params:  {
                PORTFOLIO_ID: portfolio_id,
                TYPE: 1,
                SYMBOL: record.Symbol,
                CURRENCY: 'USD',
                SIDE: trades[i].side,
                PRICE: trades[i].price,
                VOLUME: trades[i].volume,
                TRADE_TIME: trades[i].data,
                FEE: 2
            }});
        }
        return commands;
    },

    initComponent: function (arguments) {
        me = this;

        var cbPortfolios = Ext.create({
            xtype: 'combobox',
            fieldLabel: 'Portfolio',
            name: 'portfolios',
            displayField: 'name',
            labelWidth: 100,
            width: 300,
            valueField: 'portfolio_id',
            store: {
                fields: ['portfolio_id', 'name', 'portfolio_type'],
                data: []
            },
            allowBlank: false,
            typeAhead: true,
            queryMode: 'local'
        })
        var currency = Ext.create({
                xtype: 'textfield',
                name: 'textfield1',
                fieldLabel: 'Currency',
                labelWidth: 100,
                allowBlank: false,
                width: 300,
                value: 'USD'
            }
        )

        me.items = [{
            xtype: 'form',
            width: 300,
            items: [
                cbPortfolios,
                {
                    xtype: 'filefield',
                    name: 'fileimport',
                    fieldLabel: 'Import File',
                    labelWidth: 100,
                    allowBlank: false,
                    buttonText: 'Select file',
                    width: 300
                },

                currency,
                {
                    buttons: [{
                        text: 'Import',
                        handler: function () {
                            var form = this.up('form').getForm(), window = this.up('window');
                            if (form.isValid()) {
                                var fileReader = new FileReader(),
                                    file = form.getFields().items[1].el.down('input[type=file]').dom.files[0];
                                fileReader.addEventListener("load", function (event) {
                                    var txt = event.target.result.trim();
                                    lines = txt.replace(/\"/g, "").replace(/\r/g, "").split("\n");
                                    var titles = lines[0].split(","), rec, recs = [], par, par2

                                    var commands =[];
                                    for (var j = 1; j < lines.length; j++) {
                                        rec = lines[j].split(",")
                                        if (rec.length === titles.length) {
                                            par = {};
                                            for (var i = 0; i < rec.length; i++) {
                                                par[titles[i]] = rec[i].trim();
                                            }
                                            //    console.log("%j ", par);
                                               // me.sendTrade(par, cbPortfolios.selection.data.portfolio_id,  currency.value)
                                             commands = commands.concat(me.prepareCommandPair(par, cbPortfolios.selection.data.portfolio_id,  currency.value))
                                        }
                                    }
                                    var nord = lines.length * 2;
                                    CONTROLLER.showNotification('', 'Trade', '<b>Start importing ' + nord + ' trades</b>', 1000);
                                    var badReqs = [];
                                    var goodReqs = 0;
                                    var left = nord;
                                    var processingWindow;
                                    var allreqs =CONTROLLER.getPSService().sendCommands(commands, {
                                        one: true,
                                        handler: function (data, id, rez) {
                                            left--
                                            console.log('-------------->'+left);
                                            if (!processingWindow){
                                                processingWindow = CONTROLLER.showNotification('', 'Trade', 'Send '+nord+' Trades', 50000);

                                            } else {
                                                processingWindow.update('Sent  Trades: <b><span style="color:#0a0;">' + goodReqs +
                                                    '</span> successfully,<span style="color:#a00;">'+badReqs.length+' with problem</span> </b>')
                                                processingWindow.show();
                                            }
                                            if (Array.isArray(data)) {
                                                goodReqs++;
                                            } else {
                                                badReqs.push(data);
                                            }
                                        }
                                    })
                                    window.close();
                                });
                                fileReader.readAsText(file);
                            }
                        }
                    }]
                }
            ]


        }]
        me.callParent(arguments);

        CONTROLLER.getPSService().sendCommand('PORTFOLIOS', {}, {
            one: true, decode: true, handler: function (data) {
                cbPortfolios.store.loadData(data);
                cbPortfolios.setValue(SETTINGS.portfolio.defaultPortfolio || data[0].portfolio_id);

            }

        });

    }
});

/*
 vg Price Closed
 :
 "14.9800"
 Avg Price Open
 :
 "15.0174"
 Closed Time ET
 :
 "2014-08-11 10:28:58"
 DD $
 :
 "-153.12"
 DD Quant
 :
 "248"
 DD Time ET
 :
 "2014-08-01 12:13:00"
 DD Worst Price
 :
 "14.4000"
 DD as %
 :
 "-0.56"
 Descrip
 :
 "VISHAY INTERTECHNOLOGY"
 Open Time ET
 :
 "2014-07-21 09:36:37"
 Qty Closed
 :
 "248"
 Qty Open
 :
 "248"
 Side
 :
 "LONG"
 Symbol
 :
 "VSH"
 Trade P/L
 :
 "-14.00"
 */