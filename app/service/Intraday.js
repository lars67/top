Ext.define('top.service.Intraday', {

    requires: [
        'top.tools.YQLRequest'
    ],
    charts: {},
    chartsDateSeparator: {},
    lastLength:{},
    currentSymbol: '',
    interval: '1min',

    getIEXShift: function(h){
      var me = this;
      if(!me.localZone) {
        var d = new Date();
        me.localZone = d.getTimezoneOffset()/60;
      }
      return h + 5- 2*this.localZone;//Highchart will use UTC (convert to timezoneoffset=0)
    },
    getUnixTime: function (v) {
        v = v.replace('_', ' ');
        return new Date(v).getTime();
    },
    loadOneDateIEX: function (symbol, isToday, timeout) {
      function getYestaday() {
        var date = new Date();
        date.setDate(date.getDate() - (date.getDay() === 1 ? 3 : 1));
        return Ext.Date.format(date, 'Ymd');
      }
      var req = Ext.String.format('https://api.iextrading.com/1.0/stock/{0}/chart/{1}', encodeURI(symbol),
         isToday ? '1d' : 'date/' + getYestaday())
      return top.tools.Util.request(req, timeout)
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
         }, function () {
           return []
         })
    },

  getIntraday: function (symbol, symbolSource, callback) {
        var chartDatas = {}, hasData = false,
            me = this;
        this.currentSymbol = symbol;
        this.lastTime = 0;
        fields = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume'],
            //inute":"10:04","label":"10:04 AM","high":0,"low":0,"average":0,"volume":0,"notional":0,"numberOfTrades":0,"changeOverTime
            fieldsIEX = ['high', 'high', 'low', 'low', 'volume'];

    console.log('getIntraday  ' + symbol+' '+symbolSource);


        function loadDataIEX() {
            if (me.charts[symbol]) {
                delete me.charts[symbol];
            }

          var allData, hasOneDay = true;
            me.loadOneDateIEX(symbol, false).then( function(data){
              allData = data;
              me.loadOneDateIEX(symbol, true).then( function(data) {
                if (Array.isArray(data) && data.length > 0 ) {
                  if (allData.length === 0) {
                    allData.push.apply(allData, data);
                  }else if(allData[0].date !== data[0].date || allData[0].minute !== data[0].minute){
                    allData.push.apply(allData, data);
                    hasOneDay = false;
                  }
                }
                var rows = [], lastDate= null, hm;
                allData.forEach(function (obj) {
                  if (obj.high !== -1 && obj.low !== -1 && obj.volume !== 0) {

                    var date = obj.date.substring(6),
                       day = new Date(obj.date.substring(0,4), parseInt(obj.date.substring(4,6))-1,date),
                       hm = obj.minute.split(':');
                    day.setHours(me.getIEXShift(parseInt(hm[0])));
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
                me.lastLength[symbol] = rows[symbol];
                callback(rows);
              })
            })
        }


        loadDataIEX();
    },

    getIntradayUpdates: function (symbol,symbolSource, callback) {
        var count, me = this, rows = [];
        if (me.currentSymbol != symbol || !symbol) {
            callback([]);

        } else {

            console.log('getIntradayUpdates for  ' + symbol+' '+symbolSource);

            me.loadOneDateIEX(symbol, true, 15000).then( function(json) {
                        var ar, needadd = [], rez = {}, count, rows = [];
                        if (me.currentSymbol != symbol || !symbol || !me.charts[symbol]) {
                            callback([]);
                            return;
                        }
                       if (json && json.length > 0 && json.length > (me.lastLength[symbol] || 0)) {
                         me.lastLength[symbol] =  json.length;
                         if (Array.isArray(json) && me.charts[symbol] && me.charts[symbol].length
                            &&  me.charts[symbol][0].date === json[0].date){
                           callback([]);
                           return;
                         }
                            var rows = [],
                                lastTime = me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1][0] : 0;
                            for (var j = json.length - 1; j > 0; j--) {
                              var obj = json[j],
                                date = obj.date.substring(6),
                                day = new Date(obj.date.substring(0,4), parseInt(obj.date.substring(4,6))-1,date),
                                hm = obj.minute.split(':');
                                day.setHours(me.getIEXShift(parseInt(hm[0])));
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