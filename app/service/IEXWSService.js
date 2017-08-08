Ext.define('top.service.IEXWSService', {
    extend: 'Ext.util.Observable',

    statics: {},

    constructor: function (config) {
        var me = this;
        me.superclass.constructor.call(
            this
        );

        Ext.apply(me, {
            connected: false,
        });

        me.socket = io('https://ws-api.iextrading.com/1.0/deep',  { secure: true, transports: [ "flashsocket","polling","websocket" ] });
        socket.connect();


        socket.on('message', function (message) {
            console.log(message);
        })

        socket.on('connect', function () {
            me.connected = true;
        })
        socket.on('connect_failed', function(error) {
            me.connected = false;
        })


        socket.on('error', function(error) {
            console.log('ERROR'+ (error.message || error));
        })

        socket.on('disconnect', function () {
            me.connected = false;
        })

    }/*,

    subscribe() {
        socket.emit('subscribe', JSON.stringify({
            symbols: ['snap'],
            channels: ['tradingstatus'],
        }))
    }*/




});

