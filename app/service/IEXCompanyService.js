Ext.define('top.service.IEXCompanyService', {
    statics: {
        symbols: {},
        requested: {}
    },


    constructor: function (config) {
        this.initConfig(config);

    },

    request: function (symbol, timeout) {
        var me = this;
        var deferred = new Ext.Deferred();

        var xhr = new XMLHttpRequest();
        if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
        xhr.timeout = timeout || 5000;
        xhr.ontimeout = function () {
            deferred.reject({});
        }
       // xhr.open('GET', 'https://api.iextrading.com/1.0/stock/' + symbol + '/company', true);
       xhr.open('GET', CONTROLLER.getIEXUrl('stock/' + symbol + '/company',''), true);
       xhr.onload = function (req) {
            if (req.currentTarget && req.currentTarget.response) {
                top.service.IEXCompanyService.symbols[symbol] = JSON.parse(req.currentTarget.response);
                deferred.resolve(top.service.IEXCompanyService.symbols[symbol]);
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

    get: function (symbol) {
        var me = this;

        if (top.service.IEXCompanyService.symbols[symbol]) {
            console.log('Symbol present or requested' + symbol);
            return top.service.IEXCompanyService.symbols[symbol];
        } else {
            top.service.IEXCompanyService.symbols[symbol] = me.request(symbol)
            return top.service.IEXCompanyService.symbols[symbol]
        }

    }
});
