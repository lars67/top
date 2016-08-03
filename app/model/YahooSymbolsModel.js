Ext.define('top.model.YahooSymbolsModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'Symbol', type: 'string'},
        {name: 'Name',  type: 'string'},
        {name: 'Sector', type:'string', external:true}, //additional add request
        {name: 'StockExchange', type: 'string'},
        {name: 'server', type: 'string', external:true},
        {name: 'LastTradeTime', type: 'string'},
        {name: 'LastTradeDate', type: 'string'},
        {name: 'LastTradePrice', type: 'float', align:'right'},
        {name: 'Change', type: 'float', align:'right'},
        {name: 'ChangePercent', type: 'float', align:'right'},
        {name: 'Volume', type: 'float', align:'right'},
        {name: 'DaysHigh'},
        {name: 'ExDividendDate'},
        {name: 'Bid', type: 'float', align:'right'},
        {name: 'Ask', type: 'float', align:'right'},
        {name: 'Open', type: 'float', align:'right'},
        {name: 'Close',type: 'float', align:'right'},
        {name: 'Ratio', type: 'float', align:'right'},
        {name: 'MarketCapitalization'},
        {name: 'WeekLow', type: 'float', align:'right'},
        {name: 'WeekHigh', type: 'float', align:'right'},
        {name: 'Dividend', type: 'float', align:'right'},
        {name: 'Earnings'},
        {name: 'Currency', type: 'string'},
        {name: 'SecurityId', type:'string'},
        {name: 'SecurityIdSource', type:'string'}


    ]
});