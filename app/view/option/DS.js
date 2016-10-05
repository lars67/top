Ext.define('top.view.option.DS', {
  extend: 'Ext.util.Observable',

  requires: [
    'Ext.util.TaskManager',
    'top.tools.URLObserver'
  ],

  fields : ['percentChange', 'openInterest', 'change', 'volume', 'ask', 'impliedVolatility',
    'bid', 'lastPrice'],
  stopped:false,
  data: [],
  /*
   row 0  Bid Ask

   */
  keyMap : {},
  expirationDates : [],

  constructor: function(config){
    Ext.apply(this, config);
    this.priceObserver = Ext.create('top.tools.URLObserver');
  },

  getData:function(symbol, date) {
    var me = this;
        var lastRequest = 0;
console.log('getData: %s, %s , processing=%s | %s %s',symbol, date, me.processing, symbol, me.symbol);
    if (symbol != me.symbol) {
      me.priceObserver.subscribe(symbol);
    }
    if (symbol != me.symbol || (!!date && me.date != date)) {
      me.data = [];
      me.keyMap = {};
      me.requestNotActual =  me.processing;
    }
    if (me.processing){
      return;
    }
    me.symbol = symbol;
    me.date = date;

    function request() {
      //var promise = new Ext.Deferred();
      if (me.processing) {
        return;
      }
      me.processing = true;
      var params = {
        formatted: true,
        lang: 'en-US',
        region: 'US',
        straddle: true
        //&corsDomain=finance.yahoo.com
      };
      me.priceObserver.get(!!me.data.length, function(priceChanges, isNew, reqSymbol){
        console.log('priceChanges me.stopped=%s isNew=%s me.requestNotActual=%s', me.stopped, isNew, me.requestNotActual);
        if (me.stopped && !me.requestNotActual) {
          return;
        } else if (me.requestNotActual || (!priceChanges && isNew)){
          me.processing = false;
          me.stopped = false;
          me.requestNotActual = false;
          console.log('priceChanges next()');
          next();
        } else {
          if (me.date) {
            params.date = me.date;
          }
          lastRequest = Date.now();
          var paramsAr = [];
          for(var p in params) {
            paramsAr.push(Ext.String.format('{0}={1}', p, params[p]));
          }
          console.log('send option request %s?%s %d', paramsAr.join('&'), me.symbol, Ext.data.JsonP.requestCount);
          var req = Ext.data.JsonP.request({
            url : 'https://query.yahooapis.com/v1/public/yql',
            params : {
              q: Ext.String.format('select * from json where url="https://query2.finance.yahoo.com/v7/finance/options/{1}?{0}"',
                  paramsAr.join('&'), me.symbol),
              format:'json'
            },
            timeout: 7000,
            dataType: "json",
            success: function (result) {
              process(result.query.results, priceChanges, isNew);
            },
            failure: function (err) {
              console.log('failure '+err+' me.stopped='+me.stopped);
              me.processing = false;
              if (me.requestNotActual) {
                me.stopped = false;
                me.requestNotActual = false;
              }
              next();
            }

          });
        }
      });

    }

    function appendData(data, side, row) {
      if (row[side]) {
        me.fields.forEach(function(f, ind) {
          data.push([side + '_' + f, row[side][f].fmt, undefined]);
        })
      }
    }
    function prepareExpirationDates(expDates){
      var rez = expDates.map(function(d){
        return {label:Ext.Date.format(new Date(1000 * d), 'Y-m-d'), value: d};
      });
      return rez;
    }
    function process(result, underlying) {//underlying = initial underlying prices or changes array [{field: new: pold:},]
      me.processing = false;
      if (me.requestNotActual || !result || !result.optionChain || (result.optionChain.error && result.optionChain.error != 'null') ){
        if(me.requestNotActual) {
          me.requestNotActual = false;
          me.stopped = false;
        }
        return;
      }
      var reqSymbol = result.optionChain.result.quote.symbol;
      var res= result.optionChain.result;
      newData = (res.options && res.options.straddles) || null ,
          underlyingSymbol = res.underlyingSymbol,
          expDate = (res.options && res.options.expirationDate) || '',
          isNew = Object.keys(me.keyMap).length < 1; //first row bid/ask price
      if (!me.stopped) {
        if (!me.date && isNew) {
          me.date = expDate;
        }
        if (underlyingSymbol == me.symbol && me.date == expDate) {
          var changes = [];
          if (underlying){
            if (isNew) {
              changes.push(underlying);//add underlying row
              me.data[0] = underlying;
              me.keyMap[0] = 0;
            } else if (underlying.length > 0) {
              changes.push({row: 0, data: [].concat(underlying)});
            }
          }
          if (newData) {
            Ext.each(newData, function (r, index) {
              var oper;
              var keyIndex = r.strike.raw; //keyindex = strike price
              var ind = me.keyMap[keyIndex], //get row index
                  rowChanges = [];
              if (ind > 0) {
                oper = 'changes';
                var own_changed = [false, false];
                Ext.iterate(me.data[ind], function (key, value) {//search in fields
                  if (key.indexOf('delta_') != 0) {
                    var v, ar = key.split('_');
                    var side = ar.shift();
                    if (side == 'put' || side == 'call') {
                      var hh = r[side];
                      if (hh) {
                        var fldnm = ar.join('_');
                        if (fldnm != 'own') {
                          var v = hh[fldnm].fmt;
                          if (v != value && !(isNaN(v) && isNaN(value))) {
                            rowChanges.push([key, v, me.data[ind][key]]);
                            if (key == 'call_bid' || key == 'call_ask') {
                              own_changed[0] = true;
                            } else if (key == 'put_bid' || key == 'put_ask') {
                              own_changed[1] = true;
                            }
                            me.data[ind][key] = v;
                          }
                        }
                      }
                    }

                  }
                });
                own_changed.forEach(function (c, i) {
                  if (c) {
                    var prefix = i == 0 ? 'call' : 'put',
                        ownSide = prefix + '_own',
                        own = (parseFloat(r[prefix]['ask'].fmt) + parseFloat(r[prefix]['bid'].fmt)) / 2;
                    rowChanges.push([ownSide, own, me.data[ind][ownSide]]);
                    me.data[ind][ownSide] = own;
                  }
                });
              } else {
                var obj = {};
                if (isNew) {
                  me.expirationDates = prepareExpirationDates(res.expirationDates);
                  me.expirationDate = expDate;
                  me.fields.forEach(function (f, ind) {
                    obj['call_' + f] = r.call ? r.call[f].fmt : '';
                    obj['put_' + f] = r.put ? r.put[f].fmt : '';
                  })
                  obj['call_own'] = r.call ? (parseFloat(obj.call_bid) + parseFloat(obj.call_ask)) / 2 : '';
                  obj['put_own'] = r.put ? (parseFloat(obj.put_bid) + parseFloat(obj.put_ask)) / 2 : '';

                  me.data[index + 1] = Object.assign({}, obj);
                  me.keyMap[keyIndex] = index + 1;
                  obj.strike = r.strike.fmt;
                } else {
                  /*//key absent, add new key
                   me.data.splice(index, 0, r);
                   me.keyMap[keyIndex] = index + 1;
                   appendData(rowChanges, 'put', r);
                   appendData(rowChanges, 'call', r);
                   rowChanges.push('strike', r.strike);
                   oper ='insert';*/
                }
              }
              if (isNew) {
                changes.push(obj);
              } else if (rowChanges.length > 0) {
                changes.push({row: ind, strike: keyIndex, data: rowChanges, oper: oper});
              }
            });
          }
          if (me.processCallback && !me.stopped && changes.length > 0) {
            if (me.processCallback(changes)) {
              next()
            }
          }

        } else {
          //
          if (me.processCallback && !me.stopped) {
            //if (me.processCallback(me.data, false, true)) {
            next();
            //}
          }

        }

      }
      me.processing = false;
      me.requestNotActual = false;
      /* if (me.needResume) {
       me.needResume = false;
       console.log('need restore done processNext');
       request();
       } else {*/
      next();
      //}
    }

    function next(){
      if (me.processing || me.stopped || me.timer > 0) return;
      var d = Date.now() - lastRequest, del = SETTINGS.option.delay;
      //console.log('delay request %d',del-d);
      if (lastRequest != 0 && d+100 < del) {
        me.timer = Ext.defer(function () {
          me.timer = 0;
          //console.log('delay request finished '+me.stopped);
          if (!me.stopped) {
            request.call(me);
          }
        }, del-d);
      } else {
        request();
      }

    }

    me.stopped = false;
    request();
  },

  stop:function(preserveData){
    console.log('stop');
    var me = this;
    me.stopped = true;
    if (me.timer > 0){
      me.timer = 0;
      clearTimeout(me.timer);
    }
    if (!preserveData) {
      me.data = [];
      me.keyMap = {};
    }
  },

  resume:function(symbol, date){
    this.getData(symbol, date);
  },

  applyChanges:function (changes) {
    console.log('applyChanges %j',changes);
    this.processCallback(changes);
  }

});
