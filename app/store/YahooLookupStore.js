Ext.define('top.store.YahooLookupStore', {
    extend: 'Ext.data.Store',
    alias: 'store.yahoolookup',
    requires: [
        'Ext.data.proxy.JsonP',
        'top.model.YahooLookupModel'
    ],
    sortOnLoad: false,
    recCount: 0,
    model: 'top.model.YahooLookupModel',

    constructor: function (config) {
        var me = this;
        me.useGroups = false;
        me.useFixServer= true;

        me.callParent([config]);

    },

    proxy: {
        type: 'ajax',
        //  url: SETTINGS.loginUrl+'/top/lookup/',
        extraParams: {
            // q:  'select * from html where url ="https://s.yimg.com/aq/autoc?query=aq&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"',
            //callback: 'YAHOO.util.ScriptNodeDataSource.callbacks',
            // region: 'us',
            // lang: 'en-US'
        },
        reader: {
            type: 'json',
            // yahooFilter:'SEF',
            transform: function (data) {
                var ar = [],
                    me = this,
                    stocks = [];
                if (data.result && data.data.length > 0) {
                    stocks = data.data;
                }
                /*var s = data.results[0],
                 i1 = s.indexOf('{"ResultSet');
                 if (i1 >= 0) {
                 s = s.substring(i1, s.indexOf(');</body>'));
                 ar = JSON.parse(s).ResultSet.Result;
                 Ext.each(ar, function (r) {
                 if ((me.yahooFilter || 'SEF').indexOf(r.type) >= 0) {
                 r.country = CONTROLLER.serverFiles.getCountry(r.symbol, r.exchDisp).replace(" ", "-");
                 r.clr = '#BBB';
                 stocks.push(r);
                 }
                 });
                 }
                 }*/
                return stocks;
            }
        }
    },
    listeners: {
        load: function (store, records, successful, readOperation) {
            var query = readOperation.config.params.q,
                serverFiles = CONTROLLER.serverFiles;
            //  re = /\?query=(.*?)&/,
            //  m = re.exec(query);
            // console.log('$$$load '+(records && records.length));
            if (CONTROLLER.fix && !this.isForex) {
                var fixSymbols = CONTROLLER.fix.findSymbol.call(CONTROLLER.fix, query, 10);
                var fixInfo = [];
                fixSymbols.forEach(function (sym) {
                    fixInfo.push({
                        exch: sym.exchange,
                        country: serverFiles.getCountry(sym[55]).replace(" ", "-"),
                        symbol: sym[55],
                        name: sym[107],
                        group: '',
                        security: sym,
                        server: sym.server,
                        fix: 'none',
                        clr: '#000',
                        src: 'fix'
                    });
                });
                if (fixInfo.length > 0) {
                    store.insert(0, fixInfo);
                    console.log('$$$fix ' + fixInfo.length);
                }
            }


            if (store.useGroups) {
                var groups = [];
                if (query) {
                    query = query.toLowerCase();
                }
                Ext.each(serverFiles.groups, function (g) {
                    if (g.Name.toLowerCase().indexOf(query) >= 0 || g.FullName.toLowerCase().indexOf(query) >= 0)
                        groups.push({
                            exch: 'Group',
                            country: g.CountryName.replace(" ", "-"),
                            symbol: g.Name,
                            name: g.Note,
                            group: g.groupId,
                            src:g.Src
                        });
                });
                if (groups.length > 0) {
                    store.insert(0, groups);
                }
            }
        }
    },
    setYahooFilter: function (filter) {
        this.isForex = filter === "C";
        this.getProxy().getReader().yahooFilter = filter;
    }
});

//http://james.padolsey.com/snippets/using-yql-with-jsonp/
//http://ajaxian.com/archives/pimping-json-yql-now-offers-jsonp-x
//https://gist.github.com/henrik/265014
//http://spotfire.tibco.com/tips/2014/03/03/streaming-xml-and-json-data-from-the-web-directly-into-spotfire-clients-using-script-controls/
//http://blog.nsbasic.com/2012/03/ajax-made-simple-part-7-use-jsonp-to-get-a-stock-quote/
//http://stackoverflow.com/questions/24236582/get-stock-quotes-as-json-from-yahoo-finance-with-start-and-end-dates