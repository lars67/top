Ext.define('top.model.YahooSymbolsModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'Symbol', type: 'string', yahoo: 's', forex:true},
        {name: 'Name',  type: 'string', yahoo:'n',forex:true},
        {name: 'Sector', type:'string', external:true}, //additional add request
        {name: 'StockExchange', type: 'string', yahoo:'x',forex:true},
        {name: 'server', type: 'string', external:true},
        {name: 'LastTradeTime', type: 'string', yahoo: 't1'},
        {name: 'LastTradeDate', type: 'string', yahoo: 'd1'},
        {name: 'LastTradePrice', type: 'float', align:'right', yahoo: 'l1'},
        {name: 'LastTradeVolume', type: 'float', align:'right', yahoo: 'k3'},
        {name: 'Change', type: 'float', align:'right', yahoo: 'c1'},
        {name: 'ChangePercent', type: 'float', align:'right', yahoo: 'p2'},
        {name: 'Volume', type: 'float', align:'right', yahoo: 'v'},
        {name: 'Bid', type: 'float', align:'right', yahoo: 'b',forex:true},
        {name: 'Ask', type: 'float', align:'right', yahoo: 'a',forex:true},
        {name: 'BidSize', type: 'float', align:'right', yahoo: 'b6', forex:true},
        {name: 'AskSize', type: 'float', align:'right', yahoo: 'a5', forex:true},
        {name: 'Open', type: 'float', align:'right', yahoo: 'o'},
        {name: 'Close',type: 'float', align:'right', yahoo:'p'},
        {name: 'WeekLow', type: 'float', align:'right', yahoo:'j'},
        {name: 'WeekHigh', type: 'float', align:'right', yahoo:'k'},
        {name: 'Dividend', type: 'float', align:'right', yahoo:'d'},
        {name: 'Currency', type: 'string' , yahoo:'c4'},
        {name: 'SecurityId', type:'string'},
        {name: 'SecurityIdSource', type:'string'}


    ]
});
/*
 //http://search.cpan.org/~edd/Finance-YahooQuote/YahooQuote.pm
 http://www.financialwisdomforum.org/gummy-stuff/Yahoo-data.htm

 */