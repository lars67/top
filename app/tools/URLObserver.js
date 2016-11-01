Ext.define('top.tools.URLObserver', {
  fields: ['call_ask', 'call_bid', 'call_lastPrice'],

  subscribe: function(symbol, timeout) {
    var me = this;
    console.log('URLObserver subscribe ' + symbol);
    me.stop();
    me.symbol = symbol;

    function sanitarize(v) {
      return v === 'N/A' ?  '' : v;
    }
    function request(getChanges, callback) {
      console.log('URLObserver: send price request '+me.symbol);
      var req = Ext.data.JsonP.request({
        url: 'https://query.yahooapis.com/v1/public/yql?format=json&env=store%3A%2F%2Fdatatables.org%2Falltableswithkeys&',
        params: {
          q: Ext.String.format("select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s={0}&f=abl1s&e=.csv'",
              me.symbol),
        },
        //timeout: (timeout || 5000),

        success: function (result) {
          if (!result.query || !result.query.results) {
            callback(null);
            return;
          }
          var obj = result.query.results.row,
              reqSymbol = obj && obj.col3;
          console.log('URLObserver: request succesful reqSymbol='+reqSymbol+' me.symbol='+me.symbol+' '+me.stopped);
          if (me.symbol === reqSymbol && !me.stopped) {
            var isNew = !getChanges || Object.keys(me.data).length == 0,
            keys = Object.keys(obj),
            changes = [],
            newObj = {},
            ownChanged = false;
            keys.forEach(function (rowCell, i) {
              var v = sanitarize(obj[rowCell]);
              if (!getChanges) {
                if (isNew) {
                  newObj[me.fields[i]] = v;
                } else if (v != me.data[rowCell]) {
                  changes.push([me.fields[i], v, undefined]);
                  if (i < 2) {
                    ownChanged = true;
                  }
                }
                me.data[rowCell] = v;
              } else if (v != me.data[rowCell]) {
                changes.push([me.fields[i], v, me.data[rowCell]]);
                me.data[rowCell] = v;
                if (i < 2) {
                  ownChanged = true;
                }
              }
            });
            if (ownChanged || isNew) {
              var newOwn = (parseFloat(obj.col0) + parseFloat(obj.col1)) / 2;
              if (isNew) {
                me.data['own'] = newOwn;
                newObj.call_own = newOwn;
              } else if (me.data['own'] != newOwn) {
                changes.push(['call_own', newOwn, me.data['own']]);
                me.data['own'] = newOwn;
              }
            }
            if (isNew) {
              console.log(newObj);
              callback(newObj, isNew, reqSymbol);
            } else {
              // console.log(changes);
              callback(changes, isNew, reqSymbol);
            }
          } else {
            if (!me.stopped){
              callback(null);
            }
          }
        },
        failure: function () {
          console.log("URLObserver not ok");

          callback(null);
        }

      });
    }
    me.stopped = true;
    me.get = function(getChanges, callback){
        me.stopped = false;
        request(getChanges, callback);
    }

  },

  stop:function(){
    var me = this;
    me.stopped = true;
    me.data = {}
  }

});
/*
 Object
 col0
 :
 "36.00"
 col1
 :
 "35.75"
 col2
 :
 "N/A"
 col3
 :
 "N/A"
 col4
 :
 "35.70"
 col5
 :
 "35.62"
 */
/*
 https://query.yahooapis.com/v1/public/yql?q=select%20*%20from%20html%20where%20url%20%3D%22https%3A%2F%2Fs.yimg.com%2Faq%2Fautoc%3Fquery%3Din%26callback%3Dc%26region%3Dus%26lang%3Den-US%26page%3D1%26start%3D0%26limit%3D25%22&format=json&callback=
 https://query.yahooapis.com/v1/public/yql?q=select%20*%20from%20html%20where%20url%20%3D%22https%3A%2F%2Fs.yimg.com%2Faq%2Fautoc%3Fquery%3Din%26callback%3Dc%26region%3Dus%26lang%3Den-US%26page%3D1%26start%3D0%26limit%3D25%22&page=1&start=0&limit=25&callback=Ext.data.JsonP.callback48
 */