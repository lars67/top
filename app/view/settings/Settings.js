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

                Ext.create('top.view.settings.MarketGridTab', {title: STRINGS.get('marketGrid')}),
                Ext.create('top.view.settings.FixServersTab', {title: STRINGS.get('fixServers')}),
                /*     {
                    xtype:'container',
                    margin:'10 0 5 0',
                    padding:'0 5',
                    title: WINDOWSMNG.strings.get('transactions'),
                    layout: {
                        type: 'vbox',
                        align: 'stretch'
                    },
                    items : [
                        Ext.create('Radarlite.view.settings.settingsHeader',{
                            data : {
                                title :  WINDOWSMNG.strings.get('transactions')+" "+ WINDOWSMNG.strings.get('settings'),
                                text : WINDOWSMNG.strings.get('settings.transactions.text')
                            }
                        }),
                        Ext.create('Radarlite.view.settings.transactions', {initialTab:this.tab})
                    ]
                },*/
               // Ext.create('Radarlite.view.option.optionSettings', {title: WINDOWSMNG.strings.get('optionWindow'), showHeader:true}),
               // Ext.create('Radarlite.view.settings.news', {title: WINDOWSMNG.strings.get('news')})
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
            //Ext.getCmp('soundConfirmation').setValue(WINDOWSMNG.soundConfirmation);
         /*   var num = 0;
            if(this.tab){
                switch (this.tab) {
                    case 'transactions' :
                        num = 1;
                        break;
                    case 'options':
                        num = 2;
                        break;

                }
            }
            me.setActiveTab(num);*/




        }


    })
