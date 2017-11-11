Ext.define('top.service.IEXUrlSubscriber', {
    data: {},
    url: '',
    delay: 5000,
    interval: 30000,
    asIs:false,
    /*
    { subscribe: (data, cischanges), url
     */
    constructor: function(config){
        this.initConfig(config);

    },

    request: function (url, timeout) {
        return new Ext.Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
            //xhr.withCredentials = true;
            xhr.timeout = timeout || 5000;
            xhr.ontimeout = function () {
                reject([]);
            }
            xhr.open('GET', url, true);
            xhr.onload = function (req) {
                resolve(req);
            }
            xhr.onerror = function () {
                reject([]);
            }

            xhr.send();
        })
    },

    get: function(url) {
        var me = this;
        this.url = this.url || url;
        me.request(this.url, this.delay).then(function (data) {
                if (data.currentTarget && data.currentTarget.response) {
                    var newData = JSON.parse(data.currentTarget.response);
                    if (me.asIs && !me.stopped) {
                        me.subscribe || me.subscribe(me.data);
                        me.next();
                    } else if (Object.keys(me.data).length < 1 && !me.stopped) {
                        me.data = newData;
                        me.subscribe || me.subscribe(me.data);
                        me.next();
                    } else {
                        var changes = {};
                        Object.keys(newData).forEach(function(key) {
                            if (newData[key] !== me.data[key]) {
                                changes[key] = newData[key];
                            }
                        })
                        if (Object.keys(changes).length && !me.stopped) {
                            me.subscribe || this.subscribe(changes, true);
                        }
                        me.next();
                    }
                }

        },
        function() {
            me.next();
        });
    },

    next: function() {
        var me = this;
        console.log('next')
        me.timeout = Ext.defer( function() {
            if (!me.stopped) {
                me.load();
            }
        }, me.interval);
    },

    stop: function() {
        var me = this;
        me.stopped = true;
        if (me.timeout) {
            clearTimeout(me.timeout);
            me.timeout =0;
        }
    }




});
