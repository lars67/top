Ext.define('top.model.YahooSymbolsModel', {
    extend: 'Ext.data.Model',
    fields: [
        {name: 'Symbol', type: 'string', yahoo: 's', forex:true, c:0},
        {name: 'Name',  type: 'string', yahoo:'n',forex:true, c:1},
        {name: 'Sector', type:'string', external:true}, //additional add request
        {name: 'StockExchange', type: 'string', yahoo:'x',forex:true, c:6},
        {name: 'server', type: 'string', external:true},
        {name: 'LastTradeTime', type: 'string', yahoo: 't1', c:15},
        {name: 'LastTradeDate', type: 'string', yahoo: 'd1', c:14},
        {name: 'LastTradePrice', type: 'float', align:'right', yahoo: 'l1', c:7},
        {name: 'LastTradeVolume', type: 'float', align:'right', yahoo: 'k3', c:8},
        {name: 'Change', type: 'float', align:'right', yahoo: 'c1', c:9},
        {name: 'ChangePercent', type: 'float', align:'right', yahoo: 'p2', c:10},
        {name: 'Volume', type: 'float', align:'right', yahoo: 'v', c:16},
        {name: 'Bid', type: 'float', align:'right', yahoo: 'b',forex:true, c:2},
        {name: 'Ask', type: 'float', align:'right', yahoo: 'a',forex:true, c:4},
        {name: 'BidSize', type: 'float', align:'right', yahoo: 'b6', forex:true, c:3},
        {name: 'AskSize', type: 'float', align:'right', yahoo: 'a5', forex:true, c:5},
        {name: 'Open', type: 'float', align:'right', yahoo: 'o', c:12},
        {name: 'Close',type: 'float', align:'right', yahoo:'p', c:13},
        {name: 'High',type: 'float', align:'right', yahoo:'', c:0},
        {name: 'Low',type: 'float', align:'right', yahoo:'', c:0 },
        {name: 'MarketCap',type: 'float', align:'right', yahoo:'', c:0 },
        {name: 'PE_Ratio',type: 'float', align:'right', yahoo:'', c:0 },
        {name:  'YtdChange',type: 'float', align:'right', yahoo:'', c:0 },

//        {name: 'WeekLow', type: 'float', align:'right', yahoo:'j'},
//        {name: 'WeekHigh', type: 'float', align:'right', yahoo:'k'},
        {name: 'Dividend', type: 'float', align:'right', yahoo:'d'},
        {name: 'Currency', type: 'string' , yahoo:'c4', c:11},
        {name: 'SecurityId', type:'string'},
        {name: 'SecurityIdSource', type:'string'} ,
        {name: 'src', type:'string'},
        {name: 'country', type:'string', c:17}



    ]
});
/*
 //http://search.cpan.org/~edd/Finance-YahooQuote/YahooQuote.pm
 http://www.financialwisdomforum.org/gummy-stuff/Yahoo-data.htm

 */