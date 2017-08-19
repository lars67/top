'use strict';
const request = require('request');
const rp = require('request-promise');
const csv = require('csvtojson')
function googleHelper() {
    var ei;
    const url = 'https://www.google.com/finance/';

    getEI();

    function getEI() {
        request('https://www.google.com/finance', function (error, response, body) {
            var m = body.match(/<input type=hidden name="ei" value="(\w+)"/m);
            if (m) {
                ei = m[1];
                console.log('ei=' + ei);
            } else {
                //console.log(body);
            }
        });
    }

    this.symbolLookup = (req) => {
        return rp(`${url}match?matchtype=matchall&ei=${ei}&q=${req}`).then(
            (html) => {
                return JSON.parse(html);
            }
        )
    }

    function parseDate(s) {
        var months = {
            jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
            jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
        };
        var p = s.split('-');
        if (p[2].length == 2) p[2] = '20' + p[2];
        return new Date(p[2], months[p[1].toLowerCase()], p[0]);
    }

    this.historical = (req, start) => {
        return new Promise((resolve, reject) => {
            var ar = [];
            start =  start || 'Jan+1+2017'
            csv()
                .fromStream(request.get(`${url}historical?q=${req}&startdate=${start}&output=csv`))
                .on('csv', (csvRow) => {
                    csvRow[0] = parseDate(csvRow[0]).getTime();
                    ar.push(csvRow)
                })
                .on('done', (error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(ar.reverse());
                    }
                })
        })
    }
}

exports.googleHelper = googleHelper;
/*
 https://futures.io/reviews-brokers-data-feeds/31385-google-finance-historical-daily-data-retrieved-programmatically.html
http://www.networkerror.org/component/content/article/1-technical-wootness/44-googles-undocumented-finance-api.html
 http://www.marketcalls.in/database/google-realtime-intraday-backfill-data.html
    */