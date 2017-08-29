'use strict';
const request = require('request');
const rp = require('request-promise');
const fs = require('fs');

function topHelper() {
    let iexSymbols;
    /* TOP                                 IEX       Yahoo
     {name: 'symbol', type: 'string'},      *          *
     {name: 'name',  type: 'string'},       *          *
     {name: 'exch', type: 'string'},                   *
     {name: 'type', type: 'string'},                   *
     {name: 'exchDisp', type: 'string'},               *
     {name: 'typeDisp', type: 'string'},               *
     {name: 'group', type: 'string'},
     {name: 'country', type: 'string'}   United-States
     {name  'src'                       iex         yahoo
     */

    //snbb6aa5xl1k3c1p2c4op
    const topQuoteFields = [
        {name: 'Symbol', type: 'string', yahoo: 's', forex: true, c: 0},
        {name: 'Name', type: 'string', yahoo: 'n', forex: true, c: 1},
        {name: 'Sector', type: 'string', external: true}, //additional add request
        {name: 'StockExchange', type: 'string', yahoo: 'x', forex: true, c: 6},
        {name: 'server', type: 'string', external: true},
        {name: 'LastTradeTime', type: 'string', yahoo: 't1'},
        {name: 'LastTradeDate', type: 'string', yahoo: 'd1'},
        {name: 'LastTradePrice', type: 'float', align: 'right', yahoo: 'l1', c: 7},
        {name: 'LastTradeVolume', type: 'float', align: 'right', yahoo: 'k3', c: 8},
        {name: 'Change', type: 'float', align: 'right', yahoo: 'c1', c: 9},
        {name: 'ChangePercent', type: 'float', align: 'right', yahoo: 'p2', c: 10},
        {name: 'Volume', type: 'float', align: 'right', yahoo: 'v'},
        {name: 'Bid', type: 'float', align: 'right', yahoo: 'b', forex: true, c: 2},
        {name: 'Ask', type: 'float', align: 'right', yahoo: 'a', forex: true, c: 4},
        {name: 'BidSize', type: 'float', align: 'right', yahoo: 'b6', forex: true, c: 3},
        {name: 'AskSize', type: 'float', align: 'right', yahoo: 'a5', forex: true, c: 5},
        {name: 'Open', type: 'float', align: 'right', yahoo: 'o', c: 12},
        {name: 'Close', type: 'float', align: 'right', yahoo: 'p', c: 13},
        {name: 'WeekLow', type: 'float', align: 'right', yahoo: 'j'},
        {name: 'WeekHigh', type: 'float', align: 'right', yahoo: 'k'},
        {name: 'Dividend', type: 'float', align: 'right', yahoo: 'd'},
        {name: 'Currency', type: 'string', yahoo: 'c4', c: 11},
        {name: 'SecurityId', type: 'string'},
        {name: 'SecurityIdSource', type: 'string'}
    ]

    //IEX {"symbol":"A","name":"Agilent Technologies Inc.","date":"2017-08-18","isEnabled":true,"type":"N/A"}
    //Yahoo {"symbol":"AA","name":"Alcoa Corporation","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"}
    function getIEXSymbolse() {
        rp({url: `https://api.iextrading.com/1.0/ref-data/symbols`, timeout: 15000})
            .then(html => {
                iexSymbols = JSON.parse(html).map(i => Object.assign(i, {country: 'United-States', src: 'iex'})
                )
                ;
                console.log('IEX symbolas are loaded');
            })
            .catch(function (err) {
                console.log('ERROR loading IEX Symbols ' + err);
                var obj;
                fs.readFile('iex_symbols.json', 'utf8', function (err, data) {
                    if (err) throw err;
                    iexSymbols = JSON.parse(data).map(i => Object.assign(i, {country: 'United-States', src: 'iex'})
                    )
                    ;
                    console.log('IEX symbolas are loaded from file');
                });
            });
    }

    getIEXSymbolse();

    this.symbolLookup = (req) => {
        const q = req.toLowerCase();
        let filtered = (iexSymbols || []).filter((iex) => {
            return iex.symbol.toLowerCase().indexOf(q) === 0 || iex.name.toLowerCase().indexOf(q) === 0;
        })
        if (filtered.length> 15) {
            filtered = filtered.slice(0,15);
        }
        console.log('top/symbolLookup filtered.length='+ filtered.length);
        return filtered;
    }


    this.mixLookup = (values, yahooHelper) => {//[0:iex, 1:yahoo]
        var used = [];
        values = values.map(v => v || []);
        console.log('mixLookup '+values.length+' '+values[0].length+' '+values[1].length);
        let iex = values[0].map(iex => {
                iex.exch = 'IEX';
                return iex;
            }),
            rez = values[1].map((v) => {
                let itrg = iex.findIndex((i, ind) => i.symbol === v.symbol);
                if (itrg >= 0) {
                    used.push(itrg);
                    return iex[itrg];
                } else {
                    v.country = yahooHelper.getCountry(v.symbol);
                    return v;
                }
            })
        console.log(' rez.length'+rez.length+' iex.length'+iex.length);
        let skipped = 0;
        if (iex.length > 0) {
            iex.some ((iexi, i)=> {
                console.log('l'+i);
                if (used.length <= 0 || used.indexOf(i) < 0) {
                    rez.push(iex[i])
                }
                if (i>10) return true;
            });
        }
        console.log('TOP mixLookup returned:' + rez.length + ' values');
        return rez;
    }


}

exports.topHelper = topHelper;
