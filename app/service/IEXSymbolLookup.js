Ext.define('top.service.IEXSymbolLookup', {
    symbols: [],
    loaded: false,
    pending: [],
    request: function (url, timeout) {
        return new Ext.Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
            //xhr.withCredentials = true;
            xhr.timeout = timeout || 5000;
            xhr.ontimeout = function () {
                reject([]);
            }
            xhr.open('GET', url, true);
            xhr.onload = function (req) {
                resolve(req);
            }
            xhr.onerror = function () {
                reject([]);
            }

            xhr.send();
        })
    },

    load: function() {
        var me = this,
            now = Date.now();

        function sendRequest() {
            console.log('$$$iex_symbols lookup: sendRequest ');
            me.request('https://api.iextrading.com/1.0/ref-data/symbols', 25000).then(function (data) {
                if (data.currentTarget && data.currentTarget.response) {
                    me.loaded = true;
                    me.symbols = JSON.parse(data.currentTarget.response);
                    DB.setParam('iex_symbols', {symbols:me.symbols, date:now});
                    me.symbols.forEach(function(s){
                       s.country =  'United-States';
                    });
                    processPending();
                }

            });
        }

        function processPending(){
            while(me.pending.length > 0) {
                me.pending.shift()(me.symbols);
            }
        }

        DB.getParam('iex_symbols').then(function (doc) {
var t1=Date.now();
            if (doc && doc.value && doc.value.date) {
console.log('$$$iex_symbols lookup: getParam '+ (Date.now()-t1));
                if (doc.value.symbols) {
                    me.symbols = doc.value.symbols.map(function(s){
                        s.country = 'United-States';
                        return s;
                    });

                }
                if (( now - doc.value.date) / 24 / 60 / 60000 > (SETTINGS.iex.frequencyDownload || 7)) {
                    sendRequest();
                } else {
                    me.loaded = true;
                    processPending();
                }

            } else {
                sendRequest();

            }
        });
    },

    getSymbols: function() {
        var me = this;

        return new Ext.Promise(function (resolve, reject) {
            if (me.loaded) {
                resolve(me.symbols);
            } else {
                me.pending.push(resolve);
            }
        });
    }

});