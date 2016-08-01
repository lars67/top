/**
 * Created by Victor on 14.08.2015.
 */
Ext.define('top.service.YahooLookup', {
    requires: [
        'top.tools.YQLRequest'
    ],
    lookup: function(symbol) {
        return new Ext.Promise(function (resolve, reject) {
            var store = Ext.getStore('top.store.YahooLookupStore');
            store.recCount = Ext.data.JsonP.requestCount;
            Ext.data.JsonP.request({
                url: "https://s.yimg.com/aq/autoc?callback=YAHOO.util.ScriptNodeDataSource.callbacks",
                params: {
                    query: symbol,
                    region: 'us',
                    lang: 'en-US'
                },
                crossDomain: true,
                type: "GET",
                dataType: "json",
                scope: this,
                success: function (data) {
                    resolve(data['ResultSet']['Result']);
                },
                failure: function (er) {
                    reject(er);
                }
            });

        })
    }

});