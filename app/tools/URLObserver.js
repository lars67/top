Ext.define('top.tools.URLObserver', {
  fields: ['call_ask', 'call_bid', 'call_lastPrice'],

  subscribe: function(symbol, timeout) {
    var me = this;
    console.log('URLObserver subscribe ' + symbol);
    me.stop();
    me.symbol = symbol;

    function request(getChanges, callback) {
      me.processing = true;
      console.log('URLObserver: send price request '+me.symbol);
      var req = Ext.data.JsonP.request({

        url: 'https://query.yahooapis.com/v1/public/yql?format=json&env=store%3A%2F%2Fdatatables.org%2Falltableswithkeys&',
        params: {
          q: Ext.String.format("select * from csv where url='http://finance.yahoo.com/d/quotes.csv?s={0}&f=abl1s&e=.csv'",
              me.symbol),
        },
        timeout: (timeout || 5000),
        success: function (result) {
          me.processing = false;
          var isNew = !getChanges || Object.keys(me.data).length == 0;
          if (me.stopped) {
            callback(null, isNew);
          } else {
            var obj = result.query.results.row,
                keys = Object.keys(obj),
                changes = [],
                newObj = {},
                ownChanged = false;

            keys.forEach(function (rowCell, i) {
              if (!getChanges) {
                if (isNew) {
                  newObj[me.fields[i]] = obj[rowCell];
                } else if (obj[rowCell] != me.data[rowCell]) {
                  changes.push([me.fields[i], obj[rowCell], undefined]);
                  if (i < 2) {
                    ownChanged = true;
                  }
                }
                me.data[rowCell] = obj[rowCell];
              } else if (obj[rowCell] != me.data[rowCell]) {
                changes.push([me.fields[i], obj[rowCell], me.data[rowCell]]);
                me.data[rowCell] = obj[rowCell];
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
              callback(newObj, isNew);
            } else {
              // console.log(changes);
              callback(changes);
            }
          }
        },
        failure: function () {
          console.log("URLObserver not ok");
          me.processing = false;
          callback(null, isNew);
        }

      });
    }


    me.stopped = true;
    me.get = function(getChanges, callback){
      if (me.stopped && me.processing) {
        console.log('URLObserver waiting request is finished');
      } else {
        me.stopped = false;
        request(getChanges, callback);
      }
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