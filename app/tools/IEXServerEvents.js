Ext.define('top.tools.IEXServerEvents', {

  constructor: function (par) {
    Ext.apply(this, par);
    this.symbolsData = {};
    this.symbolsChanges = {};
    this.symbols = '';
    this.source = null;
    this.stopped = true;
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
      this.source = new EventSource('https://apisse-tops.iextrading.com/1.0/tops?symbols=' + this.symbols)
      console.log('START EventSource' + this.symbols);
      this.stopped = false;
      this.source.onopen = function (event) {
        console.log('sse onopen' + symbols);
      };
      this.source.onmessage = function (event) {
        console.log('sse ' + event.data);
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
