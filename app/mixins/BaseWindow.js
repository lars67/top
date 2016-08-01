Ext.define('top.mixins.BaseWindow', {
        extend: 'Ext.plugin.Abstract',
        alias: 'plugin.basewindow',
        maximize: true,
        init: function (cmp) {
            this.setCmp(cmp);
        },
        setWinConfig: function(c) {
            this.winConfig = c;
        },
        getWinConfig:function (par) {
            var obj = this.winConfig;
            Ext.apply(obj, par);
        return obj;
    },
    getSnapshot:function (par) {
        var cfg = {config:{type:this.$className}};
        delete par.id;
        if(par) {
            Ext.apply(cfg, par);
        }
        return cfg;
    }

});