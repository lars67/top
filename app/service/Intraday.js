Ext.define('top.service.Intraday', {
    requires: [
        'top.tools.YQLRequest'
    ],
    charts: {},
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

        function loadDataIEX() {
            console.log('loadData for  ' + symbol);
            if (me.charts[symbol]) {
                delete me.charts[symbol];
            }
            top.tools.Util.request('https://api.iextrading.com/1.0/stock/' + encodeURI(symbol) + '/chart/1d')
                .then(function (request) {
                    var json;
                    try {
                        json = JSON.parse(request.currentTarget.response);
                        if (json.result) {
                            json = json.data;
                        }
                    } catch (err) {
                        callback([]);
                    }


                    if (json) {
                        var rows = [], hm;
                        json.forEach(function (obj) {
                            if (obj.high !== -1 && obj.low !== -1 && obj.volume !==0) {

                                var day = new Date(),
                                    hm = obj.minute.split(':');
                                day.setHours(parseInt(hm[0]));
                                day.setMinutes(parseInt(hm[1]))
                                day.setSeconds(0);
                                day.setMilliseconds(0);
                                var row = [day.getTime()];
                                row.push.apply(row, fieldsIEX.map(function (nm) {
                                    return nm ? parseFloat(obj[nm]) : 0
                                }));

                                rows.push(row);
                            }
                        });
                        //rows = rows.reverse();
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

        if (symbolSource === 'iex') {
            loadDataIEX();

        } else {
            loadDataYahoo()
        }
    },

    getIntradayUpdates: function (symbol,symbolSource, callback) {
        var count, me = this, rows = [];
        if (me.currentSymbol != symbol || !symbol) {
            callback([]);

        } else {

            console.log('loadData for  ' + symbol+' '+symbolSource);
            if (symbolSource ==='iex') {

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
            } else {
                top.tools.Util.request(SETTINGS.loginUrl + '/yahoo/iii/?q='+encodeURI(symbol)+'&start='+me.lastTime, 15000)
                    .then(function (request) {
                        var rows;
                        try {
                            rows = JSON.parse(request.currentTarget.response);
                        } catch (err) {
                            callback([]);
                        }
                        if (rows && rows.result && rows.data && rows.data.length>0) {
                            rows = rows.data;
                            me.lastTime = rows[rows.length -1][0];
                            if (me.charts[symbol]) {
                                me.charts[symbol].push.apply(me.charts[symbol], rows);
                            } else {
                                me.charts[symbol] = rows;
                            }

                            callback({add:rows});
                        } else {
                            console.log("not ok");
                            callback([]);
                        }
                    }, function (err) {
                        callback([]);
                    });
            }

        }
    },


    getIntradayUpdatesOld: function (symbol, callback) {
        var count, me = this, rows = [];
        if (me.currentSymbol != symbol || !symbol) {
            callback([]);

        } else {

            console.log('loadData for  ' + symbol);

            top.tools.Util.request('https://api.iextrading.com/1.0/stock/' + encodeURI(symbol) + '/chart/1d')
                .then(function (request) {
                    var ar, needadd = [], rez = {}, count, rows = [];

                    var lastT = me.charts[symbol] && me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1] : 0;


                    function add(rows, tmin) {
                        var rezAdd = [];
                        Ext.each(rows, function (row, rowN) {
                            ar = [];
                            var trow = row[0];
                            if (trow > tmin) {
                                /*Ext.iterate(row, function (key, value) {
                                 ar.push(ar.length == 0 ? trow : parseFloat(value));
                                 });*/
                                rezAdd.push(row);
                            }
                        });
                        return [].concat(rezAdd);
                    }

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


                    if (json) {
                        var rows = [];
                        json.forEach(function (obj) {
                            var day = new Date(),
                                hm = obj.minute.split(':');
                            day.setHours(parseInt(hm[0]));
                            day.setMinutes(parseInt(hm[1]))
                            day.setSeconds(0);
                            day.setMilliseconds(0);
                            var row = [day.getTime()];
                            row.push.apply(row, fieldsIEX.map(function (nm) {
                                return nm ? parseFloat(obj[nm]) : 0
                            }));
                            rows.push(row);
                        });
                        //rows = rows.reverse();


                        if (rows && rows.length) {
                            count = rows.length;
                            var tstart = rows[0][0], tendNew = rows[rows.length - 1][0],
                                tend = me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1][0] : 0;
                            if (tstart > tend) {
                                console.log('$$$callback all add');
                                rez.add = add(rows, tend);
                                callback(rez);
                            } else if (me.tendNew == tendNew || tendNew <= tend) {
                                //no changes
                                console.log('$$$callback no changes');
                                callback(null);
                            } else {
                                var processed = false;
                                var spri = '';
                                var lend = me.charts[symbol].length > 5 ? 5 : me.charts[symbol].length;
                                for (var j = 0; j < lend; j++) {
                                    spri += me.charts[symbol][me.charts[symbol].length - lend + j][0] + " ";
                                }
                                console.log(spri);
                                for (var j = me.charts[symbol].length - 1; j >= 0; j--) {
                                    if (me.charts[symbol][j][0] > tstart) {
                                        var ind = _.findIndex(rows, function (r) {
                                            return r[0] == me.charts[symbol][j][0];
                                        });
                                        if (ind > 0) {
                                            needadd = [];
                                            rez.remove = j + 1;
                                            if (j + 1 < me.charts[symbol].length) {
                                                for (var i = ind + 1; i < count; i++) {
                                                    ar = [];
                                                    rows[i].forEach(function (value) {
                                                        //  ar.push(ar.length == 0 ? 1000 * parseInt(value) : parseFloat(value));
                                                        ar.push(value);
                                                    });
                                                    needadd.push(ar);
                                                }
                                                rez.add = [].concat(needadd);
                                                me.tendNew = tendNew;
                                                console.log('sendCallback1');
                                                callback(rez);
                                                processed = true;
                                                break;
                                            }
                                        }

                                    } else {
                                        console.log('sendCallback2 ' + top.tools.Util.timeNow());

                                        //remove last add >=last
                                        rez.remove = me.charts[symbol].length - 1;
                                        rez.add = add(rows, me.charts[symbol][me.charts[symbol].length - 1][0]);
                                        processed = true;
                                        callback(rez);
                                        break;
                                    }
                                    //}/
                                }
                                if (!processed) {
                                    console.log('$$$callback !rez.add');
                                    rez.add = add(rows, tend);
                                    callback(rez);
                                }

                            }

                            var updateIndex = rez.remove || 0;
                            console.log('update updateIndex=%d add.len =%j', updateIndex, rez.add ? rez.add.length : 0);
                            Ext.each(rez.add, function (p) {
                                if (!!updateIndex && updateIndex < me.charts[symbol].length) {
                                    me.charts[symbol][updateIndex] = p;
                                    updateIndex++;
                                    if (updateIndex >= me.charts[symbol].length) {
                                        updateIndex = 0;
                                    }
                                } else {
                                    me.charts[symbol].push(p);
                                }
                            });
                            //


                        } else {
                            console.log("not ok");
                            callback(null);
                        }
                        /////////me.charts[symbol] = rows;
                        //callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, function (err) {
                    callback([]);
                });


        }
    }
    /*
     getIntradayUpdates: function(symbol, callback) {
     var count, me = this;
     if (me.currentSymbol != symbol || !symbol) {
     callback([]);

     } else {
     var r = Ext.create('top.tools.YQLRequest');
     console.log('--------send request getIntradayUpdates ' + symbol + ' ' + top.tools.Util.timeNow());
     r.get("select * from csv where url='http://chartapi.finance.yahoo.com/instrument/1.0/" + encodeURI(symbol) + "/chartdata;type=quote;range=1d/csv' | tail(count=5)",
     function (rows) {
     if (me.currentSymbol != symbol || !symbol || !me.charts[symbol]) {
     callback([]);
     return;
     }
     function add(rows, tmin) {
     var rezAdd = [];
     Ext.each(rows, function (row, rowN) {
     ar = [];
     var trow = 1000 * parseInt(row['col0']);
     if (trow > tmin) {
     Ext.iterate(row, function (key, value) {
     ar.push(ar.length == 0 ? trow : parseFloat(value));
     });
     rezAdd.push(ar);
     }
     });
     return [].concat(rezAdd);
     }

     var ar, needadd = [], rez = {}, count;
     if (rows && rows.query.results && rows.query.count == 5 ) {
     count = rows.query.count;
     rows = rows.query.results.row;
     var tstart = 1000 * parseInt(rows[0]['col0']), tendNew = 1000 * parseInt(rows[count - 1]['col0']),
     tend = me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1][0] : 0;
     if (tstart > tend) {
     //updates > lasttime ->add all;
     console.log('$$$callback all add');
     rez.add = add(rows, tend);
     callback(rez);
     } else if (me.tendNew == tendNew || tendNew <= tend) {
     //no changes
     console.log('$$$callback no changes');
     callback(null);
     } else {
     var processed = false;
     var spri = '';
     var lend = me.charts[symbol].length > 5 ? 5 : me.charts[symbol].length;
     for (var j = 0; j < lend; j++) {
     spri += me.charts[symbol][me.charts[symbol].length - lend + j][0] + " ";
     }
     console.log(spri);

     for (var j = me.charts[symbol].length - 1; j >= 0; j--) {
     if (me.charts[symbol][j][0] > tstart) {
     var ind = _.findIndex(rows, function (r) {
     return 1000 * r['col0'] == me.charts[symbol][j][0];
     });
     if (ind > 0) {
     needadd = [];
     rez.remove = j + 1;
     if (j + 1 < me.charts[symbol].length) {
     for (var i = ind + 1; i < count; i++) {
     ar = [];
     Ext.iterate(rows[i], function (key, value) {
     ar.push(ar.length == 0 ? 1000 * parseInt(value) : parseFloat(value));
     });
     needadd.push(ar);
     }
     rez.add = [].concat(needadd);
     me.tendNew = tendNew;
     console.log('sendCallback1');
     callback(rez);
     processed = true;
     break;
     }
     }
     } else {
     console.log('sendCallback2 ' + top.tools.Util.timeNow());

     //remove last add >=last
     rez.remove = me.charts[symbol].length - 1;
     rez.add = add(rows, me.charts[symbol][me.charts[symbol].length - 1][0]);
     processed = true;
     callback(rez);
     break;
     }
     //}/
     }
     if (!processed) {
     console.log('$$$callback !rez.add');
     rez.add = add(rows, tend);
     callback(rez);
     }

     }

     var updateIndex = rez.remove || 0;
     console.log('update updateIndex=%d add.len =%j', updateIndex, rez.add ? rez.add.length : 0);
     Ext.each(rez.add, function (p) {
     if (!!updateIndex && updateIndex < me.charts[symbol].length) {
     me.charts[symbol][updateIndex] = p;
     updateIndex++;
     if (updateIndex >= me.charts[symbol].length) {
     updateIndex = 0;
     }
     } else {
     me.charts[symbol].push(p);
     }
     });
     //


     } else {
     console.log("not ok");
     callback(null);
     }
     }, '?format=json&');
     }
     }*/

});

/*

 */