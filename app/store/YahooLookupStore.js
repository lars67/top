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
        type: 'memory',
        reader: {
            type: 'json',
        }
    },
    listeners: {
      beforeload:function (store, operation,eOpts) {
          console.log(operation,eOpts);
          var query = operation.config.params.q;
          var exs;
          var ar = query.split('_|_');
          if (ar.length === 2) {
              query = ar[1];
              exs = ar[0];
          }
          var records = CONTROLLER.iEXInstrumentService.searchInstruments(query,exs).then(
              function resolve(records)
          {
              records = records.map (function(r) {
                  r.displaySymbol = r.symbol.split(':').shift();
                if (r.region === 'US') {
                    r.country = 'United-States';
                } else {
                    r.country = r.region
                }
                r.src ='iex'
                return r;
              })
              store.loadData(records);
              var serverFiles = CONTROLLER.serverFiles;
              if (CONTROLLER.fix && !this.isForex) {
                  var fixSymbols = CONTROLLER.fix.filterNotIEXSymbol.call(CONTROLLER.fix, query, 10);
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
                          src: 'fix',
                          isIEX: false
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
                              src: g.Src
                          });
                  });
                  if (groups.length > 0) {
                      store.insert(0, groups);
                  }
              }
              return false;
          }, function reject() {
                  store.loadData([]);
              })
      },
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
