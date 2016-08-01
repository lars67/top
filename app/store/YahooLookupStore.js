/**
 * Created by Victor on 03.06.2015.
 */
Ext.define('top.store.YahooLookupStore', {
  extend: 'Ext.data.Store',
  alias: 'store.yahoolookup',

  requires: [
    'Ext.data.proxy.JsonP',
    'top.model.YahooLookupModel'
  ],
  sortOnLoad:false,
  recCount:0,
  model: 'top.model.YahooLookupModel',
  useGroups: false,
  useFixServer:true,
  proxy: {
    type: 'jsonp',
    //url: 'https://s.yimg.com/aq/autoc',
    url : 'https://query.yahooapis.com/v1/public/yql',
    extraParams:{
      // q:  'select * from html where url ="https://s.yimg.com/aq/autoc?query=aq&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"',
      //callback: 'YAHOO.util.ScriptNodeDataSource.callbacks',
      // region: 'us',
      // lang: 'en-US'
    },
    reader: {
      type: 'json',
      transform: function(data){
        /*      var res = data['ResultSet']['Result'],
         serverFiles = CONTROLLER.serverFiles;
         //exch:"NYQ"  exchDisp: "NYSE"   name: "Motorola Solutions, Inc."    symbol:"MSI"               type : "S" typeDisp: "Equity
         Ext.each(res, function(r){
         r.country = serverFiles.getCountry(r.symbol, r.exchDisp).replace(" ", "-");
         });
         return res;*/
        var ar = [];
        if (data.results.length > 0){
          var s = data.results[0],
              i1 = s.indexOf('{"ResultSet');
          if (i1>=0){
            s = s.substring(i1, s.indexOf(');</body>'));
            var ar = JSON.parse(s).ResultSet.Result;
            Ext.each(ar, function(r){
              r.country =  CONTROLLER.serverFiles.getCountry(r.symbol, r.exchDisp).replace(" ", "-");
              r.clr = '#BBB';
            });
          }
        }
        return ar;
      }
    }
  },
  listeners: {
    beforeload: function (store, operation, eOpts) {
      //     var data = CONTROLLER.cache.get('look_'+operation.config.params.query);
    /*  var data = CONTROLLER.cache.get('look_' + operation.config.params.q); //TODO need hide/stop loadinbng
      if (data && data.length > 0) {
        store.loadData(data);
        return false;
      } else {
        // this.recCount = store.recCount = Ext.data.JsonP.requestCount;
        console.log('beforeload lookup ' + store.recCount);
      }*/
    },

    load: function (store, records, successful, readOperation) {
      var query = readOperation.config.params.q,
          serverFiles = CONTROLLER.serverFiles;
      var re = /\?query=(.*?)&/;
      var m = re.exec(query);
      var fixSymbols = CONTROLLER.fix.findSymbol(m[1], 7);
      var fixInfo = [];
      fixSymbols.forEach(function (sym) {
        fixInfo.push(
            {
              exch: sym.exchange,
              country: 'Ukraine',
              symbol: sym[55],
              name: sym[107],
              group: '',
              security: sym,
              server: sym.server,
              clr: '#000'
            });
      });
      if (fixInfo.length > 0) {
        store.insert(0, fixInfo);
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
              group: g.groupId
            });
        });
        if (groups.length > 0) {
          store.insert(0, groups);
        }

      }

      if (store.getCount()) {
        var lookupAr = [];
        store.getData().each(function (r) {
          lookupAr.push(r.data);
        });
        CONTROLLER.cache.put('look_' + query, lookupAr);
      }


    }

  }
});

//http://james.padolsey.com/snippets/using-yql-with-jsonp/
//http://ajaxian.com/archives/pimping-json-yql-now-offers-jsonp-x
//https://gist.github.com/henrik/265014
//http://spotfire.tibco.com/tips/2014/03/03/streaming-xml-and-json-data-from-the-web-directly-into-spotfire-clients-using-script-controls/
//http://blog.nsbasic.com/2012/03/ajax-made-simple-part-7-use-jsonp-to-get-a-stock-quote/
//http://stackoverflow.com/questions/24236582/get-stock-quotes-as-json-from-yahoo-finance-with-start-and-end-dates