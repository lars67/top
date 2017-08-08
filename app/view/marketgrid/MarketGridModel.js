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
    visibleColumns: ['Symbol', 'Name', 'StockExchange','Bid', 'BidSize', 'Ask','AskSize',/* 'LastTradePrice', 'LastTradeVolume', */'Open', 'Close', 'Volume'],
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

            storeId : 'Symbols',
            autoLoad: false//true
        }
    },

    data: {
        symbols: "GOOG+INTC+MSFT",
        tabs: [{name:'Default', symbols:[]}]

    }
});