Ext.define('top.service.Intraday', {
    requires: [
        'top.tools.YQLRequest'
    ],
    charts : {},
    currentSymbol:'',
    interval : '1min',

    getUnixTime: function(v) {
        v = '2'+v.slice(1).replace('_', ' ');
        return new Date(v).getTime();
    },
    getIntraday: function(symbol, callback) {
        var chartDatas={}, hasData = false,
            me = this;
        this.currentSymbol =symbol;
        fields = ['Date','Open','High','Low','Close','Volume'],
        fieldsAlphavantag = ['_._open','_._high','_._low','_._close','_._volume'],
        req = Ext.create('top.tools.YQLRequest');


        function loadDataAlphavantag() {
            var par = {
                function:'TIME_SERIES_INTRADAY',
                symbol:symbol,
                apikey: SETTINGS.apiKeyAlphavantage,
                outputsize: 'full',
                interval: me.interval,
            }, dataField = 'Time_Series__'+me.interval+'_';



            console.log('loadData for  '+symbol);
            if (me.charts[symbol]){
                delete me.charts[symbol];
            }
            req.get("select * from json where url='http://www.alphavantage.co/query?" +
                top.tools.Util.toQueryParams(par)+"'",
                function(data) {

                    if (data && data.query && data.query.results && data.query.results.json && data.query.results.json[dataField]) {
                        var rows = [],
                            obj = data.query.results.json[dataField];
                        Object.keys(obj).map( function(key){
                            var p = obj[key];
                            var row = [me.getUnixTime(key)];
                            row.push.apply(row, fieldsAlphavantag.map( function(nm) { return parseFloat(p[nm])}));
                            rows.push(row);
                        });
                        rows = rows.reverse();
                        me.charts[symbol] = rows;
                        console.log('data loaded for symbol=' + symbol + ' :' + rows.length);
                        callback(rows);
                        //DB.db.historical.put({symbol: symbol, data: rows});
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, '?format=json&');
        }


//Timestamp,close,high,low,open,volume
//           p      h    g    o v
//http://finance.yahoo.com/d/quotes.csv?s=GOOG&f=st1d1phgov&e=.csv
  //      http://finance.yahoo.com/d/quotes.csv?s=" +symbol + "&f=sl1d1t1c1ohgv&e=.csv
   //         http://finance.yahoo.com/d/quotes.csv?s=GOOG&f=sl1d1t1c1ohgv&e=.csv
        function loadData() {
        console.log('loadData for  '+symbol);
            if (me.charts[symbol]){
                delete me.charts[symbol];
            }
            req.get("select * from csv where url='http://chartapi.finance.yahoo.com/instrument/1.0/"+ encodeURI(symbol) +"/chartdata;type=quote;range=1d/csv'",
                function(rows) {
                    var ar;
                    if (rows  && rows.query.results) {
                        rows = rows.query.results.row;
                        if (rows.length > 0){
                            while (rows.length > 0 && rows[0]['col0'] && rows[0]['col0'].indexOf('volume:') < 0){
                                rows.shift();
                            }
                            if(rows.length > 0) {
                                rows.shift();
                            }
                            Ext.each(rows, function (row, rowN,trows) {
                                ar = [];
                                Ext.iterate(row, function (key, value) {
                                    ar.push(ar.length==0 ? 1000*parseInt(value) : parseFloat(value));
                                });
                                trows[rowN] = [].concat(ar);
                            });
                        }
                        me.charts[symbol] = rows;
                        console.log('data loaded for symbol=' + symbol + ' :' + rows.length);
                        callback(rows);
                    } else {
                        console.log('data loaded for symbol=' + symbol +' is not ok');
                        callback([]);
                    }
                }, '?format=json&');
        }


        //loadData();
        loadDataAlphavantag();

    },

    getIntradayUpdates: function(symbol, callback) {
        var count, me = this, rows = [];
        if (me.currentSymbol != symbol || !symbol) {
            callback([]);

        } else {

            console.log('loadData for  '+symbol);
            var par = {
                function:'TIME_SERIES_INTRADAY',
                symbol:symbol,
                apikey: SETTINGS.apiKeyAlphavantage,
                outputsize: 'compact',
                interval: me.interval,
            }, dataField = 'Time_Series__'+me.interval+'_';



            req.get("select * from json where url='http://www.alphavantage.co/query?" +
                top.tools.Util.toQueryParams(par)+"'",
                function (data) {
                    if (me.currentSymbol != symbol || !symbol || !me.charts[symbol]) {
                        callback([]);
                        return;
                    }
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

                    var ar, needadd = [], rez = {}, count, rows = [];

                        obj = data && data.query && data.query.results && data.query.results.json ?
                            data.query.results.json[dataField] : {};
                    var lastT = me.charts[symbol] &&  me.charts[symbol].length > 0 ? me.charts[symbol][me.charts[symbol].length - 1] : 0;
                    Object.keys(obj).map( function(key){
                        var p = obj[key], t = me.getUnixTime(key);
                        if ( t >=lastT) {
                            var row = [t];
                            row.push.apply(row, fieldsAlphavantag.map( function(nm) { return parseFloat(p[nm])}));
                            rows.push(row);
                        }
                    });
                  /*  //rows = rows.reverse();
                    if (!rows.length) {
                        rows = [[].concat(me.charts[symbol][me.charts[symbol].length -1])];
                    }
                    var next =  [].concat(rows[rows.length -1]);
                    next[0] = next[0]+60000;
                    rows[0]=next;*/
                    if (rows) {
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
                                        return  r[0] == me.charts[symbol][j][0];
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
                }, '?format=json&');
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

