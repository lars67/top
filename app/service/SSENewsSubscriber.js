Ext.define('top.service.SSENewsSubscriber', {

    constructor: function (par) {
        this.symbol = '';
        this.callback = par.callback;
        this.stopped = true;
        this.endPoint = par.endPoint;

    },

    update: function (symbol) {
        var me = this;
        if ( symbol === ''){
            this.stop();
        } else  if (this.symbol !== symbol || this.stopped) {
            if (!this.stopped) {
                this.source.close();
            }
            this.symbol = symbol;
            this.source = new EventSource(CONTROLLER.proxyUrl+'/'+this.endPoint+'/?symbol=' + symbol);
          //  this.source = new EventSource('https://localhost:5065/news?symbol='+symbol);
            this.stopped = false;
            this.source.onopen = function (event) {
            };
            this.source.onmessage = function (event) {
                data = JSON.parse(event.data);
                me.callback(data);

            };
            this.source.onerror = function () {
                console.log('sse onerror');
            };
        }
    },



    stop: function(){
        if (!this.stopped) {
            this.source.close();
            this.stopped =true;
        }

    }


});
