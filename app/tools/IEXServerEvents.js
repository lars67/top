Ext.define('top.tools.IEXServerEvents', {

  constructor: function (par) {
    Ext.apply(this, par);
    this.symbolsData = {};
    this.symbolsChanges = {};
    this.symbols = '';
    this.source = null;
    this.stopped = true;
    this.IEX2= (window.loginOptions['IEX Premium'] === 'Yes');
  },

  update: function (symbols) {
    var me = this;
    if ( symbols==''){
        this.stop();
    } else  if (this.symbols !== symbols || this.stopped) {
      if (!this.stopped) {
        this.source.close();
      }
      this.symbols = symbols;
      //this.source = new EventSource('https://apisse-tops.iextrading.com/1.0/tops?symbols=' + this.symbols)
      this.source = new EventSource(CONTROLLER.getIEXSSEUrl(
         me.isIEX2 ? 'stocksUS' : 'tops',this.symbols));
      this.stopped = false;
      this.source.onopen = function (event) {
      };
      this.source.onmessage = function (event) {
        data = JSON.parse(event.data);
        var changes = [];
        data.forEach(function (d) {
          var symbol = d.symbol;
          if (symbol) {
            if (me.symbolsData[symbol]) {
              var s = {};
              var hasChanges =false;
              Ext.iterate(d, function (key, value) {
                if (value != me.symbolsData[symbol][key]) {
                  s[key] = d[key];
                  me.symbolsData[symbol] = d[key];
                  hasChanges= true;
                }
//"[{"symbol":"AAPL","marketPercent":0.0285,"bidSize":100,"bidPrice":168,"askSize":100,"askPrice":199.2,"volume":357285,"lastSalePrice":199.18,"lastSaleSize":100,"lastSaleTime":1555005705783,"lastUpdated":1555005720817,"sector":"technologyhardwareequipment","securityType":"commonstock"}]"
 //  [{"symbol":"AAPL","companyName":"Apple, Inc.","calculationPrice":"tops","open":200.74,"openTime":1554989400903,"close":200.62,"closeTime":1554926400456,"high":201,"low":199.21,"latestPrice":199.16,"latestSource":"IEX real time price","latestTime":"2:03:11 PM","latestUpdate":1555005791812,"latestVolume":12573980,"iexRealtimePrice":199.16,"iexRealtimeSize":7,"iexLastUpdated":1555005791812,"delayedPrice":199.38,"delayedPriceTime":1555004901057,"extendedPrice":200.94,"extendedChange":1.78,"extendedChangePercent":0.00894,"extendedPriceTime":1554989400470,"previousClose":200.62,"change":-1.46,"changePercent":-0.00728,"iexMarketPercent":0.028446999279464417,"iexVolume":357692,"avgTotalVolume":29136082,"iexBidPrice":199.2,"iexBidSize":100,"iexAskPrice":203,"iexAskSize":100,"marketCap":939095164800,"peRatio":16.23,"week52High":233.47,"week52Low":142,"ytdChange":0.26311}]"
              })
              if (hasChanges){
                changes.push(s);
              }

            } else {
              me.symbolsData[symbol] = d;
              changes.push(d)
            }
          }
        })
        if (changes.length > 0) {
          me.callback(changes);
        }
      };
      this.source.onerror = function (event) {
        console.log('sse onerror');
      };
    }
  },

  getChanges: function () {
    var me = this;
    var c = Object.keys(me.symbolsChanges).map(function(s){
      return me.symbolsData[s]
    })
    me.symbolsChanges = {};
    return c || [];
  },

  stop: function(){
    if (!this.stopped) {
      this.source.close();
      this.stopped =true;
    }

  }


})
