Ext.define('top.service.DataSubscriber', {
    constructor:function (config) {//config.communicator
        Ext.apply(this, config || {});
        this.dataHolder = {};
        this.communicator = CONTROLLER.getPSService();
        return this;
    },
    dataHolder: {},
    /*
     par.id
     .load - command name;
     .loadParams, loadCallback
     .subscribe - command name
     .subscribeParams, subscribeCallback
     .unsubscribe

     */

    subscribe: function(par, newPar) {
        var me = this,
            re = /\<cmd\s+_Op=\"([^"]+)/gi;

        function loadSubscribe(par) {
            me.communicator.sendCommand (par.load, par.loadParams, {one:true, decode:true, handler: function (data) {
                par.loadCallback(data);
            }});
            par.messageId = me.communicator.sendCommand (par.subscribe, par.subscribeParams, {one: false, decode:true, handler: function (data, qid, res) {
                if (par.messageId==qid ){
                    var op;
                   /* re.lastIndex = 0;
                    match = re.exec(res);
                    var op =1;
                    if (match && match[match.length - 1]) {
                        op = match[1];
                    }*/
                    if (data && data.length > 0){
                        par.subscribeCallback(data, 2);
                    }

                }
            }});
            return par.messageId;
        }

        if (!par.id) {
            par.id = top.tools.Util.getUUID();
        }

        var data = me.dataHolder[par.id];
        if (data) {
            if (data.messageId){
                me.communicator.sendCommand (par.unsubscribe, Object.assirn(unsubscribeParams, {MessageID: data.messageId}));
                data.messageId = 0;
            }
        } else {
            data = me.dataHolder[par.id] = par;
        }
        Ext.apply(data, newPar || {});
        return loadSubscribe(data)
    },

    remove: function(par) {
        var me = this,
            data = this.dataHolder[par.id];
        if (data && data.messageId) {
            me.communicator.sendCommand (par.unsubscribe, Object.assign(par.unsubscribeParams, {MessageID:data.messageId}));
            data.messageId = 0;
        }
    }

})


