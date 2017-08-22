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
    //IEX {"symbol":"A","name":"Agilent Technologies Inc.","date":"2017-08-18","isEnabled":true,"type":"N/A"}
    //Yahoo {"symbol":"AA","name":"Alcoa Corporation","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"}
    function getIEXSymbolse() {
         rp({url:`https://api.iextrading.com/1.0/ref-data/symbols`, timeout:15000})
         .then(html => {
         iexSymbols = JSON.parse(html).map(i => Object.assign(i, {country: 'United-States', src: 'iex'}));
         console.log('IEX symbolas are loaded');
         })
         .catch(function (err) {
         console.log('ERROR loading IEX Symbols '+err);
             var obj;
             fs.readFile('iex_symbols.json', 'utf8', function (err, data) {
                 if (err) throw err;
                 iexSymbols = JSON.parse(data).map(i => Object.assign(i, {country: 'United-States', src: 'iex'}));
                 console.log('IEX symbolas are loaded from file');
             });
         });
    }

    getIEXSymbolse();

    this.symbolLookup = (req) => {
        const q = req.toLowerCase();
        let filtered = iexSymbols.filter((iex) => {
            return iex.symbol.toLowerCase().indexOf(q) === 0 || iex.name.toLowerCase().indexOf(q) === 0;
        })
        return filtered;
    }



    this.mixLookup = (values) => {//[0:iex, 1:yahoo]
        var used = [];
        let iex = values[0],
            rez = values[1].map((v) => {
                let itrg = iex.findIndex((i, ind) => i.symbol === v.symbol);
                if (itrg >= 0) {
                    used.push(itrg);
                    return iex[itrg];
                } else {
                    return v;
                }
            })
        let skipped = 0,
            i = 0;

        while (rez.length < 10 &&  i < iex.length) {
            if (used.indexOf(i) < 0) {
                rez.push(iex[i])
                i++;
            }
        }
        return rez;
    }


}

exports.topHelper = topHelper;
