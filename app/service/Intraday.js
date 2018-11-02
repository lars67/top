Ext.define('top.service.Intraday', {
    requires: [
        'top.tools.YQLRequest'
    ],
    charts: {},
    chartsDateSeparator: {},
    currentSymbol: '',
    interval: '1min',

    getUnixTime: function (v) {
        v = v.replace('_', ' ');
        return new Date(v).getTime();
    },
    getIntraday: function (symbol, symbolSource, callback) {
        var chartDatas = {}, hasData = false,
            me = this;
        this.currentSymbol = symbol;
        this.lastTime = 0;
        fields = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume'],
            //inute":"10:04","label":"10:04 AM","high":0,"low":0,"average":0,"volume":0,"notional":0,"numberOfTrades":0,"changeOverTime
            fieldsIEX = ['high', 'high', 'low', 'low', 'volume'];

      function getYestaday() {
          var date = new Date();
          date.setDate(date.getDate() - (date.getDay() === 1 ? 3 : 1));
          return Ext.Date.format(date, 'Ymd');
      }
      function loadOneDateIEX(symbol, isToday) {
        var req = Ext.String.format('https://api.iextrading.com/1.0/stock/{0}/chart/{1}', encodeURI(symbol),
           isToday ? '1d' : 'date/'+getYestaday())
        return top.tools.Util.request(req)
           .then(function (request) {
             var json;
             try {
               json = JSON.parse(request.currentTarget.response);
               if (Array.isArray(json)) {
                 return json;
               }
             } catch (err) {

             }
             return [];
           }, function() {return []})
      }


        function loadDataIEX() {
            if (me.charts[symbol]) {
                delete me.charts[symbol];
            }
            var allData, hasOneDay = true;
            loadOneDateIEX(symbol, false).then( function(data){
              allData = data;
              loadOneDateIEX(symbol, true).then( function(data) {
                if (Array.isArray(data) && allData[0].date !== data[0].date){
                  allData.push.apply(allData, data);
                  hasOneDay = false;
                }
                var rows = [], lastDate= null, hm;
                allData.forEach(function (obj) {
                  if (obj.high !== -1 && obj.low !== -1 && obj.volume !== 0) {

                    var date = obj.date.substring(6),
                       day = new Date(obj.date.substring(0,4), parseInt(obj.date.substring(4,6))-1,date),
                       hm = obj.minute.split(':');
                    day.setHours(parseInt(hm[0]));
                    day.setMinutes(parseInt(hm[1]))
                    day.setSeconds(0);
                    day.setMilliseconds(0);
                    var row = [day.getTime()];
                    row.push.apply(row, fieldsIEX.map(function (nm) {
                      return nm ? parseFloat(obj[nm]) : 0
                    }));
                    if(lastDate !== date && lastDate){
                      me.chartsDateSeparator[symbol]= row[0]
                    }
                    lastDate = date;
                    rows.push(row);
                  }
                });
                if (hasOneDay && rows.length) {
                  me.chartsDateSeparator[symbol]= rows[rows.length-1][0];
                }
                me.charts[symbol] = rows;
                callback(rows);
              })
            })
        }


        function loadData() {
            console.log('loadData for  ' + symbol);
            if (me.charts[symbol]) {
                delete me.charts[symbol];
            }
            req.get("select * from csv where url='http://chartapi.finance.yahoo.com/instrument/1.0/" + encodeURI(symbol) + "/chartdata;type=quote;range=1d/csv'",
                function (rows) {
                    var ar;
                    if (rows && rows.query.results) {
                        rows = rows.query.results.row;
                        if (rows.length > 0) {
                            while (rows.length > 0 && rows[0]['col0'] && rows[0]['col0'].indexOf('volume:') < 0) {
                                rows.shift();
                            }
                            if (rows.length > 0) {
                                rows.shift();
                            }
                            Ext.each(rows, function (row, rowN, trows) {
                                ar = [];
                                Ext.iterate(row, function (key, value) {
                                    ar.push(ar.length == 0 ? 1000 * parseInt(value) : parseFloat(value));
                                });
                                trows[rowN] = [].concat(ar);
                            });
                        }
                        me.charts[symbol] = rows;
                        console.log('data loaded for symbol=' + symbol + ' :' + rows.length);
                        callback(rows);
                    } else {
                        console.log('data loaded for symbol=' + symbol + ' is not ok');
                        callback([]);
                    }
                }, '?format=json&');
        }


        function loadDataYahoo() {
            top.tools.Util.request(SETTINGS.loginUrl + '/yahoo/iii/?q='+encodeURI(symbol)+'&start=0')
                .then(function (request) {
                    var rows;
                    try {
                        rows = JSON.parse(request.currentTarget.response);
                    } catch (err) {
                        callback([]);
                    }
                    if (rows && rows.data && rows.data.length >0) {
                        rows = rows.data;
                        me.lastTime = rows[rows.length -1][0];
                        /*rows.forEach(function (row) {
                            row[0] = top.tools.Util.getYMDDate(row[0]);
                        });
                        DB.db.historical.put({symbol: symbol + '__' + range, data: rows});*/
                        me.charts[symbol] = rows;
                        callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, function (err) {
                    callback([]);
                });
        }

        loadDataIEX();
    },

    getIntradayUpdates: function (symbol,symbolSource, callback) {
        var count, me = this, rows = [];
        if (me.currentSymbol != symbol || !symbol) {
            callback([]);

        } else {

            console.log('loadData for  ' + symbol+' '+symbolSource);
        //    if (symbolSource ==='iex') {

                top.tools.Util.request('https://api.iextrading.com/1.0/stock/' + encodeURI(symbol) + '/chart/1d', 15000)
                    .then(function (request) {
                        var ar, needadd = [], rez = {}, count, rows = [];


                        if (me.currentSymbol != symbol || !symbol || !me.charts[symbol]) {
                            callback([]);
                            return;
                        }
                        var json;
                        try {
                            json = JSON.parse(request.currentTarget.response);
                        } catch (err) {
                            callback([]);
                        }

                       if (json && json.length > me.charts[symbol].length) {

                            var rows = [],
                                lastTime = me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1][0] : 0;
                            for (var j = json.length - 1; j > 0; j--) {
                                var day = new Date(),
                                    obj = json[j];
                                hm = obj.minute.split(':');
                                day.setHours(parseInt(hm[0]));
                                day.setMinutes(parseInt(hm[1]))
                                day.setSeconds(0);
                                day.setMilliseconds(0);
                                var row = [day.getTime()];
                                if (row[0] > lastTime) {
                                    if (obj.high !== -1 && obj.low !== -1 ) {
                                        row.push.apply(row, fieldsIEX.map(function (nm) {
                                            return nm ? parseFloat(obj[nm]) : 0
                                        }));
                                    }
                                } else {
                                    break;
                                }
                                if (row.length > 1) {
                                  rows.unshift(row);
                                }

                            }
                            rez.add = rows;
                            if (rows.length > 0) {
                                me.charts[symbol].push.apply(me.charts[symbol], rows);
                            }
                            var processed = false;
                            callback(rez);
                            //rows = rows.reverse();
                        } else {
                            callback();
                        }


                    }, function (err) {
                        callback([]);
                    });

        }
    }



});

/*

 */