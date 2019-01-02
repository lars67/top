Ext.define('top.service.IEXDeepBook', {
    subscribers:{},
    data: {},
    url: 'https://api.iextrading.com/1.0/deep/book?symbols=',
    delay: 5000,
    interval: 10000,

    constructor: function(config){
        this.initConfig(config);
        this.running = false;
    },

    request: function (symbols) {
        var me = this;
       /* setTimeout(function() {
            var newData = JSON.parse('{"AA":{"bids":[{"price":26.56,"size":100,"timestamp":1508453252774},{"price":26.55,"size":800,"timestamp":1508453249531},{"price":26.54,"size":300,"timestamp":1508453008982},{"price":26.53,"size":400,"timestamp":1508452700002},{"price":26.52,"size":400,"timestamp":1508452409341},{"price":26.51,"size":600,"timestamp":1508452224589},{"price":26.5,"size":800,"timestamp":1508452125405},{"price":26.48,"size":800,"timestamp":1508452368018},{"price":26.46,"size":500,"timestamp":1508451505606},{"price":26.43,"size":300,"timestamp":1508452522153},{"price":26.41,"size":300,"timestamp":1508449577128},{"price":26.4,"size":300,"timestamp":1508451575268},{"price":26.37,"size":300,"timestamp":1508449964050},{"price":26.33,"size":300,"timestamp":1508446561447},{"price":26.31,"size":300,"timestamp":1508445320923},{"price":26.3,"size":100,"timestamp":1508445320923},{"price":26.28,"size":300,"timestamp":1508445320923},{"price":26.25,"size":100,"timestamp":1508440854359},{"price":26.22,"size":100,"timestamp":1508439348298},{"price":26.2,"size":400,"timestamp":1508443620043},{"price":26.19,"size":200,"timestamp":1508436000454},{"price":25.79,"size":5600,"timestamp":1508434200000},{"price":25.75,"size":1100,"timestamp":1508437624020},{"price":25.69,"size":100,"timestamp":1508449907646},{"price":25.53,"size":5600,"timestamp":1508439869783},{"price":25.14,"size":5600,"timestamp":1508434200000},{"price":24.94,"size":5600,"timestamp":1508434200000},{"price":24.24,"size":100,"timestamp":1508435100070},{"price":24,"size":100,"timestamp":1508434207204}],"asks":[{"price":26.58,"size":1000,"timestamp":1508453252772},{"price":26.59,"size":500,"timestamp":1508453252771},{"price":26.6,"size":100,"timestamp":1508453218085},{"price":26.64,"size":100,"timestamp":1508452409179},{"price":26.67,"size":100,"timestamp":1508451479007},{"price":26.94,"size":5600,"timestamp":1508450327358},{"price":27,"size":100,"timestamp":1508434207082},{"price":27.2,"size":5600,"timestamp":1508449907651},{"price":27.3,"size":100,"timestamp":1508450327328},{"price":27.52,"size":5600,"timestamp":1508434200000},{"price":27.66,"size":5600,"timestamp":1508452522165},{"price":28.71,"size":100,"timestamp":1508453094133}]},"DAC":{"bids":[{"price":46.79,"size":100,"timestamp":1508453247896},{"price":45.38,"size":100,"timestamp":1508452751650},{"price":42.87,"size":100,"timestamp":1508436203626}],"asks":[{"price":46.82,"size":100,"timestamp":1508453231217},{"price":48.24,"size":100,"timestamp":1508452750421},{"price":50.7,"size":100,"timestamp":1508435543432}]}}');
            Object.keys(newData).forEach(function(s){
                me.data[s] = newData[s];
                me.notify(s, me.data[s]);
                me.next();
            });
        }, 1000)*/


                   var xhr = new XMLHttpRequest();
                    var me = this;
                    if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
                    //xhr.withCredentials = true;
                    xhr.timeout = 5000;
                    xhr.ontimeout = function () {
                        me.next();
                    }
                    xhr.open('GET', this.url + symbols, true);
                    xhr.onload = function (data) {
                        if (data.currentTarget && data.currentTarget.response) {
        //                    var newData = JSON.parse('{"BAC":{"bids":[{"price":26.56,"size":100,"timestamp":1508453252774},{"price":26.55,"size":800,"timestamp":1508453249531},{"price":26.54,"size":300,"timestamp":1508453008982},{"price":26.53,"size":400,"timestamp":1508452700002},{"price":26.52,"size":400,"timestamp":1508452409341},{"price":26.51,"size":600,"timestamp":1508452224589},{"price":26.5,"size":800,"timestamp":1508452125405},{"price":26.48,"size":800,"timestamp":1508452368018},{"price":26.46,"size":500,"timestamp":1508451505606},{"price":26.43,"size":300,"timestamp":1508452522153},{"price":26.41,"size":300,"timestamp":1508449577128},{"price":26.4,"size":300,"timestamp":1508451575268},{"price":26.37,"size":300,"timestamp":1508449964050},{"price":26.33,"size":300,"timestamp":1508446561447},{"price":26.31,"size":300,"timestamp":1508445320923},{"price":26.3,"size":100,"timestamp":1508445320923},{"price":26.28,"size":300,"timestamp":1508445320923},{"price":26.25,"size":100,"timestamp":1508440854359},{"price":26.22,"size":100,"timestamp":1508439348298},{"price":26.2,"size":400,"timestamp":1508443620043},{"price":26.19,"size":200,"timestamp":1508436000454},{"price":25.79,"size":5600,"timestamp":1508434200000},{"price":25.75,"size":1100,"timestamp":1508437624020},{"price":25.69,"size":100,"timestamp":1508449907646},{"price":25.53,"size":5600,"timestamp":1508439869783},{"price":25.14,"size":5600,"timestamp":1508434200000},{"price":24.94,"size":5600,"timestamp":1508434200000},{"price":24.24,"size":100,"timestamp":1508435100070},{"price":24,"size":100,"timestamp":1508434207204}],"asks":[{"price":26.58,"size":1000,"timestamp":1508453252772},{"price":26.59,"size":500,"timestamp":1508453252771},{"price":26.6,"size":100,"timestamp":1508453218085},{"price":26.64,"size":100,"timestamp":1508452409179},{"price":26.67,"size":100,"timestamp":1508451479007},{"price":26.94,"size":5600,"timestamp":1508450327358},{"price":27,"size":100,"timestamp":1508434207082},{"price":27.2,"size":5600,"timestamp":1508449907651},{"price":27.3,"size":100,"timestamp":1508450327328},{"price":27.52,"size":5600,"timestamp":1508434200000},{"price":27.66,"size":5600,"timestamp":1508452522165},{"price":28.71,"size":100,"timestamp":1508453094133}]},"AA":{"bids":[{"price":46.79,"size":100,"timestamp":1508453247896},{"price":45.38,"size":100,"timestamp":1508452751650},{"price":42.87,"size":100,"timestamp":1508436203626}],"asks":[{"price":46.82,"size":100,"timestamp":1508453231217},{"price":48.24,"size":100,"timestamp":1508452750421},{"price":50.7,"size":100,"timestamp":1508435543432}]}}');

                            var newData = JSON.parse(data.currentTarget.response);
                            Object.keys(newData).forEach(function(s){
                                me.data[s] = newData[s];
                                me.notify(s, me.data[s]);
                            });

                        }
                        me.next();
                    }
                    xhr.onerror = function () {
                        me.next();
                    }

                    xhr.send();

    },

    reSubscribe:function (symbolBefore, symbol, callback) {
        if (symbolBefore) {
            this.unSubscribe(symbolBefore, callback);
        }
        this.subscribe(symbol, callback);
    },

    subscribe:function (symbol, callback) {
        var me =this;
        console.log('subscribe:'+symbol );
        if (me.subscribers[symbol]){
             me.subscribers[symbol].push(callback);
        }  else {
            me.subscribers[symbol] = [callback];
        }
        console.log('subscribed:'+Object.keys(me.subscribers).join(','));

        if (me.data[symbol]){
            callback(me.data[symbol])
        } else {
            if (me.running) {
                clearTimeout(me.timeout);
                me.timeout = 0;
            }
            me.sendRequest();
        }
    },

    unSubscribe:function (symbol, callback) {
console.log('unSubscribe:'+symbol );
        if (this.subscribers[symbol]) {
            var ind = this.subscribers[symbol].indexOf(callback);
            if (~ind) {
                this.subscribers[symbol].splice(ind, 1);
                if (this.subscribers[symbol].length <= 0){
                    delete this.subscribers[symbol];
                    delete this.data[symbol];
                }
            }
        }
    },

    notify: function (symbol, data) {
        if (this.subscribers[symbol] && this.subscribers[symbol].length) {
            for (var i = this.subscribers[symbol].length - 1; i >= 0; i--) {
                if (this.subscribers[symbol][i]) {
                    this.subscribers[symbol][i](data);
                } else {
                    delete this.subscribers[symbol][i];
                }

            }

        } else {
            delete data[symbol];

        }
    },

    sendRequest: function() {
        symbols = Object.keys(this.subscribers);
        if (symbols.length) {
            this.running = true;
            this.request(symbols.join(','))
        } else {
            this.running = false;
        }
    },


    next: function() {
        var me = this;
        console.log('next')
        var symbols = Object.keys(this.subscribers);
        if (symbols.length) {
            me.running = true;
            me.timeout = Ext.defer( function() {
                me.sendRequest();
            }, me.interval);
        } else{
            me.running = false;
        }

    },


});

/*
 {"BAC":{"bids":[{"price":26.56,"size":100,"timestamp":1508453252774},{"price":26.55,"size":800,"timestamp":1508453249531},{"price":26.54,"size":300,"timestamp":1508453008982},{"price":26.53,"size":400,"timestamp":1508452700002},{"price":26.52,"size":400,"timestamp":1508452409341},{"price":26.51,"size":600,"timestamp":1508452224589},{"price":26.5,"size":800,"timestamp":1508452125405},{"price":26.48,"size":800,"timestamp":1508452368018},{"price":26.46,"size":500,"timestamp":1508451505606},{"price":26.43,"size":300,"timestamp":1508452522153},{"price":26.41,"size":300,"timestamp":1508449577128},{"price":26.4,"size":300,"timestamp":1508451575268},{"price":26.37,"size":300,"timestamp":1508449964050},{"price":26.33,"size":300,"timestamp":1508446561447},{"price":26.31,"size":300,"timestamp":1508445320923},{"price":26.3,"size":100,"timestamp":1508445320923},{"price":26.28,"size":300,"timestamp":1508445320923},{"price":26.25,"size":100,"timestamp":1508440854359},{"price":26.22,"size":100,"timestamp":1508439348298},{"price":26.2,"size":400,"timestamp":1508443620043},{"price":26.19,"size":200,"timestamp":1508436000454},{"price":25.79,"size":5600,"timestamp":1508434200000},{"price":25.75,"size":1100,"timestamp":1508437624020},{"price":25.69,"size":100,"timestamp":1508449907646},{"price":25.53,"size":5600,"timestamp":1508439869783},{"price":25.14,"size":5600,"timestamp":1508434200000},{"price":24.94,"size":5600,"timestamp":1508434200000},{"price":24.24,"size":100,"timestamp":1508435100070},{"price":24,"size":100,"timestamp":1508434207204}],"asks":[{"price":26.58,"size":1000,"timestamp":1508453252772},{"price":26.59,"size":500,"timestamp":1508453252771},{"price":26.6,"size":100,"timestamp":1508453218085},{"price":26.64,"size":100,"timestamp":1508452409179},{"price":26.67,"size":100,"timestamp":1508451479007},{"price":26.94,"size":5600,"timestamp":1508450327358},{"price":27,"size":100,"timestamp":1508434207082},{"price":27.2,"size":5600,"timestamp":1508449907651},{"price":27.3,"size":100,"timestamp":1508450327328},{"price":27.52,"size":5600,"timestamp":1508434200000},{"price":27.66,"size":5600,"timestamp":1508452522165},{"price":28.71,"size":100,"timestamp":1508453094133}]},"AA":{"bids":[{"price":46.79,"size":100,"timestamp":1508453247896},{"price":45.38,"size":100,"timestamp":1508452751650},{"price":42.87,"size":100,"timestamp":1508436203626}],"asks":[{"price":46.82,"size":100,"timestamp":1508453231217},{"price":48.24,"size":100,"timestamp":1508452750421},{"price":50.7,"size":100,"timestamp":1508435543432}]}}
 */