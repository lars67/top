'use strict';
const request = require('request');
//require('request-debug')(request);
const rp = require('request-promise');
const csv = require('csvtojson')
function yahooHelper() {
    const lookupUrl = 'https://finance.yahoo.com/_finance_doubledown/api/resource/searchassist;searchTerm=';
    const historicalUrl = 'https://query1.finance.yahoo.com/v7/finance/download/';
    const intradayUrl = 'https://partner-query.finance.yahoo.com/v8/finance/chart/';
    const optionsUrl = 'https://query2.finance.yahoo.com/v7/finance/options/';
    var crumb, yahooCookie;

    function getCrumbCookie() {
        request(`https://finance.yahoo.com/quote/goog/history`, (error, response, body) => {
            if (!error && response.statusCode == 200) {
               // console.log(body);
                var m = body.match(/"CrumbStore":{"crumb":"(\w+)"/m);
                if (m) {
                    crumb = m[1];
                    console.log('crumb=' + crumb);
                }
               // console.log(response.headers);
                yahooCookie = response.headers['set-cookie'][0].split(';').shift();//.substr(2);
                console.log('yahooCookie='+yahooCookie );

            }
        })
    }


    function testReq(req) {
        var ar=[];
        csv()
            .fromStream(
                request( {
                    gzip: true,
                    method: "GET",
                    headers: {
//                        cookie:B=espke8lcj2p9u&b=3&s=b4; PRF=t%3DGOOG%252BAAPL%252BMSFT%252BAMZN%252BAAP%252BSNAP
                        cookie: yahooCookie,
                        accept:'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                        'accept-encoding':'gzip, deflate, sdch, br',
                        'accept-language':'ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                        'cache-control':'no-cache',
                        pragma:'no-cache',
                        // referer:https://finance.yahoo.com/quote/goog/history
                        'upgrade-insecure-requests':1

                    },
                    url:`${historicalUrl}${req}?period1=1500156858&period2=1502835258&interval=1d&events=history&crumb=${crumb}`
                })//, (error, response, body) => {
                //console.log(response, body);
            )


            .on('csv', (csvRow) => {
                // csvRow[0] = parseDate(csvRow[0]).getTime();
                // 0 = "2017-07-17" 1 = "957.000000"...   6 = "1165500"
                ar.push(csvRow)
            })
            .on('done', (error) => {
                console.log('TEST REQUEST='+ar.length);

            })

    }
        getCrumbCookie();
//{"data":{"suggestionTitleAccessor":"symbol",
// "suggestionMeta":["symbol","name","exch","type","exchDisp","typeDisp"],"hiConf":false,
// "items":[{"symbol":"AA","name":"Alcoa Corporation","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAPL","name":"Apple Inc.","exch":"NAS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAOI","name":"Applied Optoelectronics, Inc.","exch":"NGM","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AABA","name":"Altaba Inc.","exch":"NGM","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAL","name":"American Airlines Group Inc.","exch":"NAS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAP","name":"Advance Auto Parts, Inc.","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAXN","name":"Axon Enterprise, Inc.","exch":"NMS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAC","name":"AAC Holdings, Inc.","exch":"NYS","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAWW","name":"Atlas Air Worldwide Holdings, Inc.","exch":"NMS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAN","name":"Aaron's, Inc.","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"}]},"meta":{}}
    this.symbolLookup = (req) => {
        return rp(`${lookupUrl}${req}`).then(
            (html) => {
                return JSON.parse(html).items.filter( i => 'SEF'.indexOf(r.type) >= 0);
            }
        )
    }

    this.test = () => {
        return new Promise((resolve, reject) => {
            request(`https://finance.yahoo.com/quote/goog/history`, (error, response, body) => {
                if (!error && response.statusCode == 200) {
                    //console.log(body);
                    var m = body.match(/"CrumbStore":{"crumb":"(\w+)"/m);
                    if (m) {
                        crumb = m[1];
                        console.log('crumb=' + crumb);
                     }
                    //console.log(response.headers);
                    yahooCookie = response.headers['set-cookie'][0].split(';').shift();//.splice(1);
                    resolve(response.headers['set-cookie']);//'set-cookie': [ 'B=ab7e4c5cp6pi3&b=3&s=vn; expires=Tue, 15-Aug-2018 21:23:15 GMT; path=/; domain=.yahoo.com' ],
                } else {
                    reject();
                }
            })
        })
    }

    function parseDate(s) {

        var p = s.split('-');
        if (p[2].length == 2) p[2] = '20' + p[2];
        return new Date(p[2], p[1], p[0]);
    }
//https://query1.finance.yahoo.com/v7/finance/download/AAPL?period1=1500156858&period2=1502835258&interval=1d&events=history&crumb=opCiJ75Oszz
    //Date,Open,High,Low,Close,Adj Close,Volume\n2017-07-17,957.000000,960.739990,949.241028,953.41
    //https://query2.finance.yahoo.com/v8/finance/chart/IBM?formatted=true&lang=en-US&region=US&period1=1487372400&period2=1495058400&interval=1d&events=div%7Csplit&corsDomain=finance.yahoo.com
    this.historical = (req) => {
        var query = req.query;
        var start = Math.round( new Date(query.start ?  query.start.replace(/\+/g, '-') : '2017-01-01').getTime()/1000);
        var end = Math.round((query.end ?  new Date( query.end.replace(/\+/g, '-')).getTime() : Date.now())/1000);
        var interval = query.interval || '1d';
        console.log('historical start='+start);
        return new Promise((resolve, reject) => {
            var ar = [];
            var url = `${historicalUrl}${query.q}?period1=${start}&period2=${end}&interval=${interval}&events=history&crumb=${crumb}`;
            console.log(url);
             csv()
                .fromStream(
                    request( {
                        gzip: true,
                        method: "GET",
                        headers: {
                            cookie: yahooCookie,
                            accept:'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                            'accept-encoding':'gzip, deflate, sdch, br',
                            'accept-language':'en-US',//ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                            'cache-control':'no-cache',
                            pragma:'no-cache',
                            'upgrade-insecure-requests':1
                        },
                        url:url
                    }))


                .on('csv', (csvRow) => {
                   // if (ar.length < 7) {
     //                   reject('Wrong data');
                    //} else {
                        //csvRow[0] = parseDate(csvRow[0]).getTime();
                        ar.push(csvRow)
                   // }
                })
                .on('done', (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(ar);
                    }
                })
        })
    }


//https://partner-query.finance.yahoo.com/v8/finance/chart/msft?range=1d&interval=5m
    this.intraday = (req, start) => {
        var url = `${intradayUrl}${req}?range=1d&interval=5m`;

            return rp(url).then(
                (html) => {
                    const json = JSON.parse(html);
                    if (!json.chart.error){
                        let timestamp = json.chart.result[0].timestamp;
                        let quote= json.chart.result[0].indicators.quote[0];
                        let ar =  timestamp.map((t,ind) => {
                           return [t,
                               quote.open[ind],
                               quote.high[ind],
                               quote.low[ind],
                               quote.close[ind],
                               quote.volume[ind],

                           ];
                        });
                        return ar;
                    } else {
                        return [];
                    }
                }
            )
    }

    //http://finance.yahoo.com/d/quotes.csv?s=AAPL+GOOG+MSFT&f=nab
    this.quotes = (req, start) => {

        return new Promise((resolve, reject) => {
            var ar = [];
            var quotesUrl = `https://finance.yahoo.com/d/quotes.csv?s=${req}&f=snbb6aaa5xl1k3c1p2`;
            console.log(`${quotesUrl}&crumb=${crumb}`);
            csv()
                .fromStream(
                    request( {
                        gzip: true,
                        method: "GET",
                        headers: {
                            cookie: yahooCookie,
                            accept:'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                            'accept-encoding':'gzip, deflate, sdch, br',
                            'accept-language':'en-US',//ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                            'cache-control':'no-cache',
                            pragma:'no-cache',
                            'upgrade-insecure-requests':1
                        },
                        url:`${quotesUrl}&crumb=${crumb}`
                    }))


                .on('csv', (csvRow) => {
                   // if (ar.length < 2) {
                     //   reject('Wrong data');
                    //} else {
                        //csvRow[0] = parseDate(csvRow[0]).getTime();
                        ar.push(csvRow)
                    //}
                })
                .on('done', (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(ar);
                    }
                })
        })
    }
    //https://query2.finance.yahoo.com/v7/finance/options/intc?formatted=true&lang=en-US&region=US&straddle=true
    this.options = (req) => {
        var url = `${optionsUrl}${req}?formatted=true&lang=en-US&region=US&straddle=true`;

        return rp(url).then(
            (html) => {
                const result = JSON.parse(html);
                if (!result || !result.optionChain || (result.optionChain.error && result.optionChain.error != 'null') ){
                    return null;
                } else {
                    return result.optionChain.result;
                }
            }
        )
    }


}

exports.yahooHelper = yahooHelper;
/*
 https://futures.io/reviews-brokers-data-feeds/31385-google-finance-historical-daily-data-retrieved-programmatically.html
http://www.networkerror.org/component/content/article/1-technical-wootness/44-googles-undocumented-finance-api.html
 http://www.marketcalls.in/database/google-realtime-intraday-backfill-data.html

doc
 http://adilapapaya.com/docs/request/
    */

//myCrumb = "a07fAG9jmUy"

//myCookie = "16n00i9cj0nj1&b=3&s=vq"
