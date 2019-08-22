Ext.define('top.service.IEXInstrumentService', {
    instruments:[],
    cachedSymbols:{},
    cachedSymbolKeys: [],


    constructor: function(config){
       this.initConfig(config);
     },

    loadInstrumentsFromDB: function() {
        var me =this;
        var deferred = new Ext.Deferred();
        DB.db.instruments.get('symbol').then(function (data) {
            if (data && data.data && data.data.length > 0) {
                me.instruments = data.data;
                deferred.resolve();
            } else {
                me.loadInstruments(true, function() {
                    deferred.resolve();
                });
            }
        })
        return deferred.promise;
    },
    request: function (timeout) {
        var me = this;
        var deferred = new Ext.Deferred();

        var xhr = new XMLHttpRequest();
        if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
        xhr.timeout = timeout || 5000;
        xhr.ontimeout = function () {
            deferred.reject({});
        }
       xhr.open('GET', CONTROLLER.proxyUrl+'/instruments/search', true);
       xhr.onload = function (req) {
            if (req.currentTarget && req.currentTarget.response) {
                me.instruments = JSON.parse(req.currentTarget.response);
                deferred.resolve(me.instruments);
            } else {
                deferred.resolve({});
            }

        }
        xhr.onerror = function () {
            deferred.reject({});
        }

        xhr.send();

        return deferred.promise;

    }.bind(this),
    loadInstruments:function(isLoad, callback){
        var me = this;
        if (isLoad) {
           me.request(10000).then(function(data){
                me.instruments = Array.isArray(data) ? data : [];
                me.instruments = me.instruments.map(function (i) {
                    return Object.assign(i, {country: 'United-States', exch: 'IEX', src: 'iex'});
                })
                callback && callback(null, me.instruments.length);
                //  vara)  m = me.instruments.map(function(i) { return {symbol: i.symbol, data: i}});
                DB.db.instruments.put({symbol:'symbol', data:me.instruments}).then(function(lastKey) {
                })['catch'](Dexie.BulkError, function (e) {
                    console.log ("Some raindrops did not succeed");
                });
            }, function(err) {
               callback && callback(true)
           });

        } else {
            DB.db.instruments.get('symbol').then(function (data) {
                if (data && data.data) {
                    me.instruments = data.data;
                }
            })
        }
    },
    get: function (symbol) {
        var me = this;
        var instrument = me.instruments.find(function(i){
            i.symbol === symbol;
        })
        return instrument;

    },
    searchInstruments: function (txt, maxRecords) {
        txt = txt.toLowerCase();
        var me = this, result = [], limit = maxRecords || 25;
        if (me.cachedSymbols[txt]) {
            return me.cachedSymbols[txt]
        }
        me.instruments.some(function(i) {

            if (i.symbol.toLowerCase().indexOf(txt) >= 0 || i.name.toLowerCase().indexOf(txt) >= 0) {
                result.push(i);
                limit--;
            }

            return !limit
        });
        if (me.cachedSymbolKeys.length > 15) {
            var key = me.cachedSymbolKeys.shift();
            delete me.cachedSymbolKeys(key);
        }
        if(result.length) {
            me.cachedSymbolKeys.push(txt);
            me.cachedSymbols[txt] = result;
        }
        return result;
    },
});

