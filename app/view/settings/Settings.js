Ext.define('top.view.settings.Settings', {
        extend:'Ext.tab.Panel',
        //xtype: 'basic-tabs',
        alias:'widget.topsettings',
    requires: [
        'top.view.settings.MarketGridTab'
        ],
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },

        onShowWin:function () {
            var me = this;
        },

        tabPosition: 'left',
        tabRotation: 0,
        initComponent:function () {
            var me = this;
            console.log('settingsPage initComponent');
            me.items= [
                Ext.create('top.view.settings.GeneralTab', {title: STRINGS.get('general')}),
                Ext.create('top.view.settings.MarketGridTab', {title: STRINGS.get('marketGrid')}),
                Ext.create('top.view.settings.FixServersTab', {title: STRINGS.get('fixServers')}),
                Ext.create('top.view.settings.TransactionsTab', {title: STRINGS.get('transaction')}),
                Ext.create('top.view.settings.OptionTab', {title: STRINGS.get('optionSettings')}),
                Ext.create('top.view.settings.ChartTab', {title: STRINGS.get('chart')}),
            ];

            this.mixins.basewindow.setWinConfig({
                title:STRINGS.get('settings'),
                iconCls:'icon-parameters',
                width:600,
                height:450,
                animCollapse:false,
                border:false,
                layout:'fit',
                showLoading:false,
                needSnapshot:false,
                layoutable:false
            });
            this.callParent(arguments);
        }
    })
