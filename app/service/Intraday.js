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
// Old {"date":"20190411","minute":"09:30","label":"09:30 AM","high":200.905,"low":200.25,"average":200.512,"volume":5829,"notional":1168785.98,"numberOfTrades":73,"marketHigh":201,"marketLow":200.25,"marketAverage":200.656,"marketVolume":382709,"marketNotional":76792727.3813,"marketNumberOfTrades":709,"open":200.905,"close":200.4,"marketOpen":200.85,"marketClose":200.448,"changeOverTime":0,"marketChangeOverTime":0},{"date":"20190411","minute":"09:31","label":"09:31 AM","high":200.41,"low":199.89,"average":200.141,"volume":7932,"notional":1587517.42,"numberOfTrades":86,"marketHigh":200.46,"marketLow":199.89,"marketAverage":200.122,"marketVolume":327490,"marketNotional":65537853.3281,"marketNumberOfTrades":1515,"open":200.4,"close":200.04,"marketOpen":200.413,"marketClose":200.02,"changeOverTime":-0.001850263325885779,"marketChangeOverTime":-0.002661271031018219},{"date":"20190411","minute":"09:32","label":"09:32 AM","high":200.77,"low":200.04,"average":200.367,"volume":5702,"notional":1142493.32,"numberOfTrades":60,"marketHigh":200.75,"marketLow":199.99,"marketAverage":200.364,"marketVolume":215576,"marketNotional":43193769.2165,"marketNumberOfTrades":1160,"open":200.04,"close":200.3,"marketOpen":200.01,"marketClose":200.207,"changeOverTime":-0.0007231487392276284,"marketChangeOverTime":-0.0014552268559126144},{"date":"20190411","minute":"09:33","label":"09:33 AM","high":200.61,"low":200.19,"average":200.369,"volume":5487,"notional":1099426.28,"numberOfTrades":49,"marketHigh":200.64,"marketLow":200.16,"marketAverage":200.385,"marketVolume":108733,"marketNotional":21788472.605,"marketNumberOfTrades":583,"open":200.22,"close":200.26,"marketOpen":200.22,"marketClose":200.28,"changeOverTime":-0.0007131742738589246,"marketChangeOverTime":-0.001350570129973761},{"date":"20190411","minute":"09:34","label":"09:34 AM","high":200.52,"low":200.04,"average":200.222,"volume":7239,"notional":1449409.24,"numberOfTrades":55,"marketHigh":200.52,"marketLow":200,"marketAverage":200.214,"marketVolume":139101,"marketNotional":27849903.123,"marketNumberOfTrades":639,"open":200.32,"close":200.39,"marketOpen":200.32,"marketClose":200.398,"changeOverTime":-0.0014462974784551152,"marketChangeOverTime":-0.0022027748983335024},{"date":"20190411","minute":"09:35","label":"09:35 AM","high":200.405,"low":200.11,"average":200.29,"volume":3480,"notional":697009.075,"numberOfTrades":36,"marketHigh":200.43,"marketLow":200.1,"marketAverage":200.271,"marketVolume":92105,"marketNotional":18445929.1352,"marketNumberOfTrades":566,"open":200.39,"close":200.32,"marketOpen":200.406,"marketClose":200.3,"changeOverTime":-0.0011071656559208847,"marketChangeOverTime":-0.0019187066422136358},{"date":"20190411","minute":"09:36","label":"09:36 AM","high":200.25,"low":199.9,"average":200.084,"volume":5675,"notional":1135478.44,"numberOfTrades":54,"marketHigh":200.31,"marketLow":199.92,"marketAverage":200.088,"marketVolume":153528,"marketNotional":30719064.7211,"marketNumberOfTrades":788,"open":200.22,"close":200.13,"marketOpen":200.3,"marketClose":200.075,"changeOverTime":-0.0021345355888924217,"marketChangeOverTime":-0.002830715253967048},{"date":"20190411","minute":"09:37","label":"09:37 AM","high":200.235,"low":200.045,"average":200.132,"volume":11000,"notional":2201455.5,"numberOfTrades":31,"marketHigh":200.27,"marketLow":200,"marketAverage":200.147,"marketVolume":109416,"marketNotional":21899233.687,"marketNumberOfTrades":491,"open":200.15,"close":200.19,"marketOpen":200.11,"marketClose":200.25,"changeOverTime":-0.0018951484200446628,"marketChangeOverTime":-0.002536679690614856},{"date":"20190411","minute":"09:38","label":"09:38 AM","high":200.24,"low":200.05,"average":200.134,"volume":5034,"notional":1007475.09,"numberOfTrades":20,"marketHigh":200.24,"marketLow":200.034,"marketAverage":200.149,"marketVolume":89464,"marketNotional":17906096.6507,"marketNumberOfTrades":472,"open":200.24,"close":200.05,"marketOpen":200.24,"marketClose":200.056,"changeOverTime":-0.0018851739546761007,"marketChangeOverTime":-0.00252671238338253
// New {"date":"20190411","minute":"09:30","label":"09:30 AM","high":200.905,"low":200.25,"average":200.512,"volume":5829,"notional":1168785.98,"numberOfTrades":73,"marketHigh":201,"marketLow":200.25,"marketAverage":200.656,"marketVolume":382709,"marketNotional":76792727.3813,"marketNumberOfTrades":709,"open":200.905,"close":200.4,"marketOpen":200.85,"marketClose":200.448,"changeOverTime":0,"marketChangeOverTime":0}
      var req = CONTROLLER.getIEXUrl(
          Ext.String.format('stock/{0}/intraday-prices/{1}', encodeURI(symbol), isToday ? '1d' : 'date/' + getYestaday()), '');
     // var req = Ext.String.format('https://api.iextrading.com/1.0/stock/{0}/chart/{1}', encodeURI(symbol),
       //   isToday ? '1d' : 'date/' + getYestaday())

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
    isCorrectData: function(obj) {
       return  obj.marketHigh && obj.marketLow && obj.marketVolume && obj.marketOpen && obj.marketClose
    },
    getIntraday: function (symbol, symbolSource, callback) {
        var chartDatas = {}, hasData = false,
            me = this;
         this.currentSymbol = symbol;
         if (me.charts[symbol]) {
             callback(me.charts[symbol]);
         }
       this.lastTime = 0;
        fields = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume'],
            //inute":"10:04","label":"10:04 AM","high":0,"low":0,"average":0,"volume":0,"notional":0,"numberOfTrades":0,"changeOverTime
            fieldsIEX = ['marketOpen', 'marketHigh', 'marketLow', 'marketClose', 'marketVolume'];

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
                        if (me.isCorrectData(obj)) {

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
                    me.lastLength[symbol] = rows.length;
                    callback(rows);
                })
            })
        }

        if (CONTROLLER.isIEXPremium()){
            if (!me.iexSubscriber) {
                console.log('----------------SUBSCRIBE', symbol);
                var isSymbolChanged = true;
                me.iexSubscriber  = Ext.create('top.service.SSENewsSubscriber', {endPoint:'intraday',callback:function(ar){
                        console.log('/INTRADAYYYYYYYYYYYYY', symbol, me.currentSymbol, ar);
                        if( me.charts[me.currentSymbol] && me.charts[me.currentSymbol].length) {
                            var rez={}, rows =[];
                           for (var j = 0; j <ar.length; j++) {
                                var obj = ar[j];
                                var ard= obj.date.split('-'),
                                   date=ard[2];
                               day = new Date(ard[0], parseInt(ard[1])-1, ard[2]),
                                   hm = obj.minute.split(':');


                                day.setHours(me.getIEXShift(parseInt(hm[0])));
                                day.setMinutes(parseInt(hm[1]))
                                day.setSeconds(0);
                                day.setMilliseconds(0);
                                var row = [day.getTime()];
                                if (me.isCorrectData(obj)) {
                                        row.push.apply(row, fieldsIEX.map(function (nm) {
                                            return nm ? parseFloat(obj[nm]) : 0
                                        }));
                                    }
                               lastDate = date;
                               if (row.length === 6) {
                                    rows.push(row);
                               }


                            }
                           if (!me.charts[me.currentSymbol]) {
                               rez = rows;
                               me.charts[me.currentSymbol] = rows;
                            } else {
                               const lastTimeSymbol = me.charts[me.currentSymbol][me.charts[me.currentSymbol].length - 1][0]
                               rows = rows.filter(function (r) {
                                   return r[0] > lastTimeSymbol
                               })
                               if (rows.length > 0) {
                                   me.charts[me.currentSymbol].push.apply(me.charts[me.currentSymbol], rows);
                               }
                               if (isSymbolChanged) {
                                   rez.add = me.charts[me.currentSymbol];
                                   isSymbolChanged =false
                               } else {
                                   rez.add = rows;
                               }
                           }



                            var processed = false;
                            callback(rez);

                            return;
                        }
                        var rows = [], lastDate= null, hm, hasOneDay=true;
                        ar.map(function(obj){


                            if (me.isCorrectData(obj)) {

                                var ar= obj.date.split('-'),
                                    date=ar[2];
                                    day = new Date(ar[0], parseInt(ar[1])-1, ar[2]),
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
                                    me.chartsDateSeparator[me.currentSymbol]= row[0]
                                    hasOneDay=false;
                                }
                                lastDate = date;
                                rows.push(row);
                            }
                        });
                        if (hasOneDay && rows.length) {
                            me.chartsDateSeparator[me.currentSymbol]= rows[rows.length-1][0];
                        }
                        me.charts[me.currentSymbol] = rows;
                        me.lastLength[me.currentSymbol] = rows.length;
                        callback(rows);
                        ////////////

                    }});
            }
            me.iexSubscriber.update(me.currentSymbol);
        } else {
            loadDataIEX();
        }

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
                                    if (me.isCorrectData(obj) ) {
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
