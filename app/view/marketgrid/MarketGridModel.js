Ext.define('top.view.marketgrid.MarketGridModel', {
    extend: 'Ext.app.ViewModel',
    alias: 'viewmodel.marketgrid',
    requires: [
        'Ext.data.StoreManager',
        'Ext.data.proxy.JsonP',
        'Ext.data.reader.Json',
        'top.model.YahooSymbolsModel',
        'top.tools.Util'
    ],
    fields: null,
    visibleColumns: ['Symbol', 'Name', 'StockExchange','Bid', 'BidSize', 'Ask','AskSize', 'LastTradePrice', 'LastTradeVolume', 'Open', 'Close', 'Volume'],
    defaultColumnsProp: {StockExchange:{align: 'right'}},

    formulas: {
        columns: {
            get: function (get) {
                var me = this;
                if (!me.fields) {
                    me.fields = Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields();
                }
                me.columns = localStorage['top_marketgrid_columns'];
                if (!me.columns) {
                    var columns = [];
                    for (var j = 0; j < me.fields.length; j++) {
                        var nm = me.fields[j].name,
                            col = {
                                text: nm,
                                dataIndex: nm,
                                hidden: me.visibleColumns.indexOf(nm) < 0,
                                type: 'string'//me.fields[j].type
                            }
                        if (Ext.isObject(me.defaultColumnsProp[nm]))
                            Ext.apply(col, me.defaultColumnsProp[nm]);
                        columns.push(col);
                    }
                    ;
                    me.columns = columns
                    return columns;
                }
            }
        }
    },

    stores: {
        Symbols: {
            model: 'top.model.YahooSymbolsModel',
         /*   proxy: {
                type: 'jsonp',
                url: "https://query.yahooapis.com/v1/public/yql?&format=json&env=store%3A%2F%2Fdatatables.org%2Falltableswithkeys&",
                extraParams: {
                    //q:"select%20*%20from%20csv%20where%20url%3D'http%3A%2F%2Ffinance.yahoo.com%2Fd%2Fquotes.csv%3Fs%3DGOOG%2BINTC%26f%3Dsnxt1d1l1c1p2vhgbaoprj1jkdec4%26e%3D.csv'&format=json&env=store%3A%2F%2Fdatatables.org%2Falltableswithkeys&"
                    q:"select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s="+"{symbols}"+"&f=snxt1d1l1c1p2vhgbaoprj1jkdec4&e=.csv'"
                },
                reader: {
                    type: 'json',

                    transform: {
                        fn: function (data) {
                            var me = this, ar=null;
                            store =  Ext.data.StoreManager.lookup('Symbols');

                            if (!this.fields) {
                                this.fields = Ext.ClassManager.get('top.model.YahooSymbolsModel').getFields();
                            }
                            if (data['query']['results']) {
                                ar = data['query']['results']['row'];

                                Ext.each(ar, function (val, ind) {
                                    var row = {};
                                    rec = store.getById(val['col0']);
                                    Ext.each(me.fields, function (fld, coln) {
                                        var v =  val['col' + coln];
                                        row[fld.name] = (v == "N/A" ? "" : v);
                                        if (fld.type == 'float' && rec && rec.data && rec.data[fld.name]) {
                                            var delta = 'delta_' + fld.name;
                                            newDelta = parseFloat(row[fld.name]) - parseFloat(rec.data[fld.name]);

                                            if (newDelta != 0) {
                                                console.log(val['col0'] + " " + fld.name + " " + fld.name + ": " + row[fld.name] + " - " + rec.data[fld.name] + " > " + newDelta);
                                                row[delta] = newDelta;
                                                row["_" + delta] = true;
                                            } else {
                                                row[delta] = rec.data[delta] || 0;
                                            }

                                        }
                                    });

                                    ar[ind] = row;

                                });
                            }


                            return ar;

                        }
                        //scope: this
                    }
                }
            },*/
            storeId : 'Symbols',
            autoLoad: false//true
        }
    },

    data: {
        symbols: "GOOG+INTC+MSFT",
        tabs: [{name:'Default', symbols:[]}]
        /* This object holds the arbitrary data that populates the ViewModel and is then available for binding. */
    }
});