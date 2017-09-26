'use strict';
const request = require('request');
//require('request-debug')(request);
const rp = require('request-promise');
const csv = require('csvtojson');
const path = require('path');
let intradaySubscribers = {};

function intradaySubscriber(symbol) {
    const encodedSymbol = encodeURIComponent(symbol);
    const intradayUrl = `https://l1-query.finance.yahoo.com/v8/finance/chart/${encodedSymbol}`;
    let data = [];
    let lastRequest = 0;

    let getNewData = (start) => {
        if (data.length > 0 && start < data[data.length - 1][0]) { //return
            let ind = data.length - 1;
            while (data[ind][0] > start && ind > 0) {
                ind--;
            }
            return data.slice(ind);
        } else {
            return [];
        }
    }
    let process = (start, resolve) => {
        var url;
        if (data.length == 0 || !start) {
            url = `${intradayUrl}?&interval=1m`//get all
            start = 0;

        } else {
            const period1 = Math.round(data[data.length - 1][0]/1000 + 1);
            const period2 = Math.round(data[data.length - 1][0]/1000 + 300);
            url = `${intradayUrl}?period1=${period1}&period2=${period2}&interval=1m`;

        }
        console.log('request Data' + url)
        return rp(url).then(html => {
            const json = JSON.parse(html);
            console.log('requested Data OK');
            if (!json.chart.error) {
                let timestamp = json.chart.result[0].timestamp;
                if (timestamp) {
                    let quote = json.chart.result[0].indicators.quote[0];
                    let ar = timestamp.map((t, ind) => {
                        return [t *1000,
                            quote.open[ind],
                            quote.high[ind],
                            quote.low[ind],
                            quote.close[ind],
                            quote.volume[ind],

                        ];
                    }).filter(item => item[1]!== null &&  item[2]!== null);
                   // while (ar.length > 0 && ar[ar.length - 1][1] == null && ar[ar.length - 1][2] == null) {
                    //    ar.pop();
                    //}
                    if (data.length) {
                        var newData = [];
                        ar.some((i, ind) => {
                            if (i[0] > data[data.length - 1][0]) {
                                data.push.apply(data, ar.slice(ind));
                                console.log('INTRADAY appended to ' + symbol + ' ' + data.length + ' ' + data[data.length - 1][0]);
                                return true;
                            }
                        })
                        resolve(getNewData(start));

                    } else {
                        data = ar;
                        console.log('set ' + symbol + ' ' + data.length + ' ' + data[data.length - 1][0]);
                        resolve(data);
                    }
                } else {
                    if (start == 0) {
                        resolve(data);
                    } else {
                        resolve([]);
                    }

                }

            } else {
                resolve([]);
            }
        })
            .catch((err) => {
                console.log('INTRADAY requested Data NOT OK ' + err);

                resolve([]);
            });

    }

    this.getData = (start) => {
        return new Promise((resolve, reject) => {
            const now = Math.round(Date.now() / 1000);
            if (!start) {
                start = 0;
            }
            if (now - lastRequest >= 60) {
                lastRequest = now;
                process(start, resolve)
            } else {
                resolve(getNewData(start));
            }
        })
    }
}

class QuoteSubscriber {

    constructor(yahooHelper) {
        this.maxDelay = 300000;
        this._lastClear = 0;
        this.yahooHelper = yahooHelper;
        this.quotes = {}; //symbol -> ar
        this.lastSymbolRequest = {}; //symbol -> ar
        this.timerId = 0;
        this.delay = 30000;
        this.stopped = false;
        this.step = 30;
        this.process();
    }

    _next() {
        if (this.stopped) return;
        console.log('_next()');
        this.timerId = setTimeout(() => {
            const delta = Date.now() - this._lastClear -this.maxDelay;
            if (delta > 0) {
                this._clearQuotes();
                this._lastClear = Date.now();
            }
            if (!this.stopped) {
                this.process();
            }
        }, this.delay);

    }

    process() {
        console.log('process()');
        let i1 = 0,
            symbols = Object.keys(this.quotes) || [],
            i2 = Math.min(i1 + this.step, symbols.length),
            reqs = [];
        if (symbols.length) {
            while (i1 < symbols.length) {
                console.log('_request '+i1 +' '+i2);
                reqs.push(this._request(symbols.slice(i1, i2)));
                i1 = i2;
                i2 = Math.min(i1 + this.step, symbols.length);
            }
            Promise.all(reqs).then((vals) => {
                this._next();
            }, err=> this._next());
        } else {
            this._next();
        }
    }

    _request(symbols) {
        const s = symbols.join('+');
        return this.yahooHelper.quotes(s).then(res => {
            res.forEach(r => {
                this.quotes[r[0]] = r;
            })
        })
    }

    getQuotes(s) {
        return new Promise((resolve, reject) => {
            let ar = s.trim().split(' ').map(e=> e.trim()).filter(e => !!e);
            let symbols = Object.keys(this.quotes);
            ar.forEach(symbol => {
                this.lastSymbolRequest[symbol] = Date.now();
            });
            let newSymbols = ar.filter(i => {
                const isNew = symbols.indexOf(i) < 0;
                if (isNew) {
                    this.quotes[i] = [];
                }
                return isNew;
            })
            if (newSymbols.length) {
                console.log('getQuotes new ' + newSymbols.join(','));
                this._request(newSymbols).then(res => {
                    resolve(this._getData(ar));
                }, err => {
                    reject(err)
                }).catch(err => {
                    reject(err);
                });

            } else {
                console.log('getQuotes old ' + ar.join(','));
                resolve(this._getData(ar));
            }
        });
    }

    _getData(symbols) {
        return symbols.map(q => {
            return this.quotes[q];
        }).filter(r=> r.length>0);
    }

    _clearQuotes() {
        let symbols = Object.keys(this.lastSymbolRequest);
        const now = Date.now();
        symbols.forEach(symbol => {
            if (now - this.lastSymbolRequest[symbol] > this.maxDelay) {
                delete this.quotes[symbol];
                delete this.lastSymbolRequest[symbol];
            }
        });
        console.log('Actual list:'+Object.keys(this.quotes).join(','));
    }

    stop() {
        if (this.timerId) {
            clearTimeout(this.timerId);
        }
        this.stopped = true;
    }
}

function yahooHelper() {
    const lookupUrl = 'https://finance.yahoo.com/_finance_doubledown/api/resource/searchassist;searchTerm=';
    const historicalUrl = 'https://query1.finance.yahoo.com/v7/finance/download/';
    const intradayUrl = 'https://partner-query.finance.yahoo.com/v8/finance/chart/';
    const optionsUrl = 'https://query2.finance.yahoo.com/v7/finance/options/';
    var crumb, yahooCookie;

    function getCrumbCookie() {
        request({timeout: 60000, url: `https://finance.yahoo.com/quote/goog/history`}, (error, response, body) => {
            if (!error && response.statusCode == 200) {
                // console.log(body);
                var m = body.match(/"CrumbStore":{"crumb":"(\w+)"/m);
                if (m) {
                    crumb = m[1];
                    console.log('crumb=' + crumb);
                }
                // console.log(response.headers);
                yahooCookie = response.headers['set-cookie'][0].split(';').shift();//.substr(2);
                console.log('yahooCookie=' + yahooCookie);

            } else {
                console.log('ERROR yahooCookie not loaded' + error);
            }
        })
    }


    function testReq(req) {
        var ar = [];
        csv()
            .fromStream(
                request({
                    gzip: true,
                    method: "GET",
                    headers: {
//                        cookie:B=espke8lcj2p9u&b=3&s=b4; PRF=t%3DGOOG%252BAAPL%252BMSFT%252BAMZN%252BAAP%252BSNAP
                        cookie: yahooCookie,
                        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                        'accept-encoding': 'gzip, deflate, sdch, br',
                        'accept-language': 'ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                        'cache-control': 'no-cache',
                        pragma: 'no-cache',
                        // referer:https://finance.yahoo.com/quote/goog/history
                        'upgrade-insecure-requests': 1

                    },
                    url: `${historicalUrl}${req}?period1=1500156858&period2=1502835258&interval=1d&events=history&crumb=${crumb}`
                })//, (error, response, body) => {
                //console.log(response, body);
            )


            .on('csv', (csvRow) => {
                // csvRow[0] = parseDate(csvRow[0]).getTime();
                // 0 = "2017-07-17" 1 = "957.000000"...   6 = "1165500"
                ar.push(csvRow)
            })
            .on('done', (error) => {
                console.log('TEST REQUEST=' + ar.length);

            })

    }


    getCrumbCookie();

    console.log(__dirname + ' ' + process.cwd());
    var countrySymbolMap = {};
    csv({noheader: true, delimiter: ";"})
        .fromFile(process.cwd() + '\\data\\countries.csv')
        .on('json', (jsonObj) => {

            countrySymbolMap[jsonObj.field1] = jsonObj.field2;
        })
        .on('done', (error) => {
            console.log('./data/countries.csv loaded')

        })

    this.iii = (ticker, start) => {
        var is = intradaySubscribers[ticker];
        if (!is) {
            is = new intradaySubscriber(ticker);
            intradaySubscribers[ticker] = is;
        }

        return is.getData(start);

    }

    this.getCountry = (ticker) => {
        return countrySymbolMap[ticker] || '';
    }

//{"data":{"suggestionTitleAccessor":"symbol",
// "suggestionMeta":["symbol","name","exch","type","exchDisp","typeDisp"],"hiConf":false,
// "items":[{"symbol":"AA","name":"Alcoa Corporation","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAPL","name":"Apple Inc.","exch":"NAS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAOI","name":"Applied Optoelectronics, Inc.","exch":"NGM","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AABA","name":"Altaba Inc.","exch":"NGM","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAL","name":"American Airlines Group Inc.","exch":"NAS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAP","name":"Advance Auto Parts, Inc.","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAXN","name":"Axon Enterprise, Inc.","exch":"NMS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAC","name":"AAC Holdings, Inc.","exch":"NYS","type":"S","exchDisp":"NYSE","typeDisp":"Equity"},{"symbol":"AAWW","name":"Atlas Air Worldwide Holdings, Inc.","exch":"NMS","type":"S","exchDisp":"NASDAQ","typeDisp":"Equity"},{"symbol":"AAN","name":"Aaron's, Inc.","exch":"NYQ","type":"S","exchDisp":"NYSE","typeDisp":"Equity"}]},"meta":{}}
    this.symbolLookup = (req) => {
        req = encodeURIComponent(req);
        return rp(`${lookupUrl}${req}`).then(
            (html) => {
                console.log('yahoo lookup ' + JSON.parse(html).items.filter(i => 'SEFI'.indexOf(i.type) >= 0).length);
                return JSON.parse(html).items.filter(i => 'SEFI'.indexOf(i.type) >= 0);
            }
        )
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
        var q = encodeURIComponent(query.q);
        var start = Math.round(new Date(query.start ? query.start.replace(/\+/g, '-') : '2017-01-01').getTime() / 1000);
        var end = Math.round((query.end ? new Date(query.end.replace(/\+/g, '-')).getTime() : Date.now()) / 1000);
        var interval = query.interval || '1d';
        console.log('historical start=' + start);
        return new Promise((resolve, reject) => {
            var ar = [];
            var url = `${historicalUrl}${q}?period1=${start}&period2=${end}&interval=${interval}&events=history&crumb=${crumb}`;
            console.log(url);
            csv()
                .fromStream(
                    request({
                        gzip: true,
                        method: "GET",
                        headers: {
                            cookie: yahooCookie,
                            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                            'accept-encoding': 'gzip, deflate, sdch, br',
                            'accept-language': 'en-US',//ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                            'cache-control': 'no-cache',
                            pragma: 'no-cache',
                            'upgrade-insecure-requests': 1
                        },
                        url: url
                    }))


                .on('csv', (csvRow) => {
                    // if (ar.length < 7) {
                    //                   reject('Wrong data');
                    //} else {
                    //csvRow[0] = parseDate(csvRow[0]).getTime();
                    if ( csvRow.length > 5 && csvRow[1]!== null &&  csvRow[2]!== null){
                        ar.push(csvRow) ;
                    }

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

//https://l1-query.finance.yahoo.com/v8/finance/chart/%5ENSEI?period2=1503641217&period1=1503605617&interval=1m&indicators=quote&includeTimestamps=true&includePrePost=true&events=div%7Csplit%7Cearn&corsDomain=in.finance.yahoo.com
//https://partner-query.finance.yahoo.com/v8/finance/chart/msft?range=1d&interval=5m
    this.intraday = (req, start) => {
        req = encodeURIComponent(req);
        var url = `${intradayUrl}${req}?range=1d&interval=5m`;
        console.log('intraday ' + url);
        return rp(url).then(
            (html) => {
                const json = JSON.parse(html);
                if (!json.chart.error) {
                    let timestamp = json.chart.result[0].timestamp;
                    let quote = json.chart.result[0].indicators.quote[0];
                    let ar = timestamp.map((t, ind) => {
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
            .catch((err) => {
                return [];
            });
    }

    //http://finance.yahoo.com/d/quotes.csv?s=AAPL+GOOG+MSFT&f=nab
    this.quotes = (req) => {
        req = encodeURIComponent(req);//.replace(/ /g, '+');
        return new Promise((resolve, reject) => {
            var ar = [];
            var quotesUrl = `https://finance.yahoo.com/d/quotes.csv?s=${req}&f=snbb6aa5xl1k3c1p2c4opd1t1v`;
            // console.log(`${quotesUrl}&crumb=${crumb}`);
            csv({noheader: true,})
                .fromStream(
                    request({
                        gzip: true,
                        method: "GET",
                        headers: {
                            cookie: yahooCookie,
                            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                            'accept-encoding': 'gzip, deflate, sdch, br',
                            'accept-language': 'en-US',//ru-RU,ru;q=0.8,en-US;q=0.6,en;q=0.4',
                            'cache-control': 'no-cache',
                            pragma: 'no-cache',
                            'upgrade-insecure-requests': 1
                        },
                        url: `${quotesUrl}&crumb=${crumb}`
                    }))


                .on('csv', (csvRow) => {
                    // if (ar.length < 2) {
                    //   reject('Wrong data');
                    //} else {
                    //csvRow[0] = parseDate(csvRow[0]).getTime();
                    csvRow.push(countrySymbolMap[csvRow[0]]);
                    ar.push(csvRow)
                    //}
                })
                .on('done', (error) => {
                    if (error) {
                        console.log('/yahoo/quotes return ERROR ' + error);
                        reject(error);
                    } else {
                        console.log('/yahoo/quotes return ' + ar.length + ' records');
                        resolve(ar);
                    }
                })
        })
    }
    //https://query2.finance.yahoo.com/v7/finance/options/intc?formatted=true&lang=en-US&region=US&straddle=true
    this.options = (req) => {
        req = encodeURIComponent(req);
        var url = `${optionsUrl}${req}?formatted=true&lang=en-US&region=US&straddle=true`;

        return rp(url).then(
            (html) => {
                const result = JSON.parse(html);
                if (!result || !result.optionChain || (result.optionChain.error && result.optionChain.error != 'null')) {
                    return null;
                } else {
                    return result.optionChain.result;
                }
            }
        )
    }


}


exports.yahooHelper = yahooHelper;
exports.QuoteSubscriber = QuoteSubscriber;
/*
 https://futures.io/reviews-brokers-data-feeds/31385-google-finance-historical-daily-data-retrieved-programmatically.html
 http://www.networkerror.org/component/content/article/1-technical-wootness/44-googles-undocumented-finance-api.html
 http://www.marketcalls.in/database/google-realtime-intraday-backfill-data.html

 doc
 http://adilapapaya.com/docs/request/
 */

//myCrumb = "a07fAG9jmUy"

//myCookie = "16n00i9cj0nj1&b=3&s=vq"
