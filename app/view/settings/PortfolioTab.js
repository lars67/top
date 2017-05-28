Ext.define('top.view.settings.PortfolioTab', {
    extend:'Ext.tab.Panel',
    alias:'widget.portfolios_settings',
    requires: [
        'top.view.settings.SettingsHeader'
    ],

    /*getWinConfig:function (par) {
        var obj = {
            width:500,
            height:400,
            title:STRINGS.get('portfoliosSettings'),
            iconCls:'icon-portfolio',
            animCollapse:false,
            border:false,
            needSnapshot:false,
            showLoading:false,
            layoutable:false,
            layout:'fit'};
        Ext.apply(obj, par);
        return obj;
    },*/

    bodyPadding:5,
    activeTab:0,
    flex:1,

    initComponent:function () {
        var me = this,
            tempChk = {};
        me.started = false;

        function disablePortfolioridView(grouping){
           /* var v, isCurrency =  grouping == 'currency';
            var pf_layout = me.getComponent('pf_layout');
            var cb_portfolioridView = pf_layout.getComponent('cb_portfolioridView');
            cb_portfolioridView.items.each(function(chk){
                if (chk.name!== 'total'){
                    chk.setDisabled(isCurrency);
                    if (isCurrency){
                        tempChk[chk.name] = chk.getValue();
                        v = false;
                    } else  if (tempChk.hasOwnProperty(chk.name)){
                        v = tempChk[chk.name];
                    }
                    chk.setValue(v)
                }

            })*/

        }

        function colorRenderer(v) {
            v = v || '';
            var lower = v.toLowerCase();
            return Ext.String.format('<span  class="top-colorpicker" style="background: #{0}"></span><span>{1}</span>', lower, v);
        }

        function  fixColor(c) {
            if(c[0] == '#'){
                return c.substring(1);
            } else {
                return c;
            }
        }

        function getColSource() {
            function toBool(b) {
                if(b && typeof b === 'string' && b.toLowerCase()=='false')
                    return false;
                else
                    return !!b;
            }
            var source = {};
            for(var k in SETTINGS.portfolio.display) {
                source[k+'_color'] =  fixColor(me.params.display[k].color || SETTINGS.portfolio.display[k].color);
                source[k+'_bkg'] = fixColor(me.params.display[k].bkg || SETTINGS.portfolio.display[k].bkg);
                source[k+'_bold'] = toBool(me.params.display[k].bold || SETTINGS.portfolio.display[k].bold);
            }
            return source;
        }
        function appendLen(l, s) {
            for (var j =0; j<l; j++){
                s = '.'+s;
            }
            s[0]='-';
            return s;
        }
        function getColSourceConfig() {
            var me = this,
                sourceConfig = {};
            for(var k in SETTINGS.portfolio.display) {
                var nm = top.tools.Util.getColumnText(k, 'portfolioSettings')
                sourceConfig[k+'_color'] ={renderer: colorRenderer, displayName: nm + ' Color',
                        editor: { xtype: 'colorfield', selectOnFocus: true }};
                sourceConfig[k+'_bkg'] = {renderer: colorRenderer, displayName: appendLen(nm.length, 'Background'),
                    editor: { xtype: 'colorfield', selectOnFocus: true }};
                sourceConfig[k+'_bold'] = { displayName:  appendLen(nm.length, 'Bold'), type:'boolean'};
            }
            return sourceConfig;
        }

        var isStarted=0;
        me.groupsActivated = false;

        console.log('portfolios initComponent %j',me.params);
        if (!me.hasOwnProperty('params')){
            me.params = SETTINGS.portfolio;
            console.log('portfolios initComponent params=%j', me.params);
            DB.getParam("portfolio").then(function (doc) {
                if (doc)
                    Ext.merge(me.params, doc.value);
                console.log('isStarted get()');
                start();
            });
        } else{
            start();
        }

        var cbPortfolios =  Ext.create({
                xtype: 'combobox',
                displayField:'name',
                valueField:'portfolio_id',
                labelWidth:154,

                fieldLabel:STRINGS.get('defaultPortfolio'),
                queryMode:'local',
                value : me.params.defaultPortfolio,
                store:Ext.create('Ext.data.Store', {
                    model:'top.model.portfoliosModel',
                    data: [] }),
                listeners:{
                    select:function (combo, record, ndex) {
                        me.params.defaultPortfolio = record.data.portfolio_id;
                        me.saveParams(me);
                    }

                }
            });
        me.psService = CONTROLLER.getPSService();
        me.psService.init(function() {
                cbPortfolios.store.loadData(CONTROLLER.getPSService().portfolios);
        });
        me.items = [
            {
                title:STRINGS.get('display'),
                itemId:'pf_layout',

                items:[
                    {
                        xtype:'checkboxgroup',
                        itemId:'cb_portfolioridView',
                        fieldLabel:STRINGS.get('display'),
                        labelWidth:150,
                        columns:1,
                        items:[
                            //{ boxLabel:STRINGS.get('contractPosition'), name:'contractPosition'},
                            { boxLabel:STRINGS.get('assetTypeTotal'), name:'underlyingTotal'},
                            { boxLabel:STRINGS.get('currencyTotal'), name:'currencyTotal'},
                            { boxLabel:STRINGS.get('industryTotal'), name:'industryTotal'},
                            { boxLabel:STRINGS.get('sectorTotal'), name:'sectorTotal'},
                            { boxLabel:STRINGS.get('subregionTotal'), name:'subregionTotal'},
                            { boxLabel:STRINGS.get('regionTotal'), name:'regionTotal'},
                            { boxLabel:STRINGS.get('total'), name:'total'}
                        ],

                        listeners:{
                            change:function (fld, newValue, oldValue, eOpts) {
                                var me = fld.up('portfolios_settings');
                                for (var pv in  newValue) { //add property
                                    if (!me.params.layout.hasOwnProperty(pv))
                                        me.params.layout[pv]=newValue[pv];
                                }

                                for (var k in me.params.layout) {
                                    me.params.layout[k] = newValue.hasOwnProperty(k);
                                }
                                if (me.started)
                                    me.saveParams(me);
                            }
                        }
                    },
                    {
                        xtype:'checkbox',
                        itemId:'contractPosition',
                        fieldLabel:STRINGS.get('contractPosition'),
                        labelWidth:154,
                        listeners:{
                            change:function (fld, newValue, oldValue, eOpts) {
                                var me = fld.up('portfolios_settings');
                                if (me.started) {
                                    me.params.contractPosition = newValue;
                                    me.saveParams(me);
                                }
                            }
                        }
                    },
                    {
                        xtype: 'checkbox',
                        itemId: 'currencyExposure',
                        fieldLabel: 'Currency Exposure',
                        labelWidth: 154,
                        listeners: {
                            change:function (fld, newValue, oldValue, eOpts) {
                                var me = fld.up('portfolios_settings');
                                if (me.started) {
                                    me.params.currencyExposure = newValue;
                                    me.saveParams(me);
                                }
                            }
                        }
                    },
                    {
                        xtype:'textfield',
                        itemId:'floatFormat',
                        fieldLabel:STRINGS.get('floatFormat'),
                        labelWidth:154,
                        listeners:{
                            change:function (fld, newValue, oldValue, eOpts) {
                                var me = fld.up('portfolios_settings');
                                if (me.started)
                                    me.params.floatFormat = newValue;
                                   me.saveParams(me);
                            }
                        }
                    },

                     cbPortfolios,
                    {
                        xtype: 'combobox',
                        displayField:'label',
                        valueField:'value',
                        labelWidth:154,
                        fieldLabel:STRINGS.get('basePrice'),
                        queryMode:'local',
                        store :Ext.create('Ext.data.Store', {
                            model:'top.model.lvCombo',
                            data : [
                            {value:0, label:'Bid'}, {value:1, label:'Offer'}, {value:2, label:'Last'},
                                {value:3, label:'Open'}, {value:4, label:'Close'},
                            {value:5, label:'High'}, {value:6, label:'Low'}, {value:7,  label:'Average'}]

                        }),
                        value : me.params.basePrice,
                        listeners:{
                            select:function (combo, record, ndex) {
                                me.params.basePrice = record.data.value;
                                me.saveParams(me);
                                WINDOWSMNG.fireEvent('portfolioGridSubscriptionPricesChanged');
                            }

                        }
                    },
                    {
                        xtype: 'combobox',
                        displayField:'label',
                        valueField:'value',
                        labelWidth:154,
                        fieldLabel:STRINGS.get('marketPrice'),
                        queryMode:'local',
                        store :Ext.create('Ext.data.Store', {
                            model:'top.model.lvCombo',
                            data : [
                                {value:0, label:'Bid'}, {value:1, label:'Offer'}, {value:2, label:'Last'},
                                {value:3, label:'Open'}, {value:4, label:'Close'},
                                {value:5, label:'High'}]

                        }),
                        value : me.params.marketPrice,
                        listeners:{
                            select:function (combo, record, ndex) {
                                me.params.marketPrice = record.data.value;
                                me.saveParams(me);
                                WINDOWSMNG.fireEvent('portfolioGridSubscriptionPricesChanged');
                            }

                        }
                    },
                ]
            },
            {
                title:'Group',
                id:'pf_Group',
                items:[
                    {
                        xtype:'radiogroup',
                        vertical:true,
                        id:'cb_portfolioGroup',
                        fieldLabel:'Groups',
                        columns:1,
                        items:[
                            { boxLabel:STRINGS.get('noGroup'), name:"pf_group", inputValue:'no'},
                            { boxLabel:STRINGS.get('contractCurrency'), name:"pf_group", inputValue:'currency'},
                            { boxLabel:STRINGS.get('assetType'), name:"pf_group", inputValue:'underlying'},
                            { boxLabel:STRINGS.get('economySectors'), name:"pf_group", inputValue:'sectorName'},
                            { boxLabel:STRINGS.get('regions'), name:"pf_group", inputValue:'region'}
                        ],
                        listeners:{
                            change:function (fld, newValue, oldValue, eOpts) {
                                var me = fld.up('portfolios_settings');
                                me.params.group = newValue.pf_group;
                                disablePortfolioridView(me.params.group);
                                me.saveParams(me);
                            }
                        }

                    }


                ]
            } ,
            {
                title:'Colors',
                id:'pf_Colors',
                overflowY:'auto',
                tbar: [
                    {
                        xtype:'tbfill'
                    },
                    {
                        text:'Save',
                        handler: function() {
                            me.saveColors(me)//me.saveOptionSettings
                        }
                    },
                    {
                        text:'Load default',
                        handler: function() {
                            me.loadDefault.call(me);
                        }
                    }
                ],
                items:[
                    {
                        xtype: 'propertygrid',
                        sortableColumns: false,
                        nameColumnWidth: 180,
                        source: getColSource(),
                        sourceConfig: getColSourceConfig(),
                        width:450,

                    }
                ]
            },
            {
                title: 'Subscribers',
                id:'pf_Subscribers',
                items: [
                    {//portfolio_id="66" name="five" type="1" account_balance="0.0000" accumulate_result="0.0000" share="2"
                        xtype: 'gridpanel',

                        columns: [
                            {
                                header: 'Id',
                                dataIndex: 'portfolio_id',
                                width: 70,
                            }, {
                                header: 'Portfolio',
                                dataIndex: 'name',
                                flex: 1,
                            }, {
                                header: 'User',
                                dataIndex: 'user',
                                width: 150,
                            }, {
                                xtype: 'actioncolumn',
                                width: 30,
                                sortable: false,
                                menuDisabled: true,
                                items: [{
                                    iconCls: 'icon_delete',
                                    tooltip: 'Stop share',
                                    handler: me.stopShare.bind(me)
                                }]
                            }
                        ],
                        store: {
                            data: [],
                            fields: ['portfolio', 'share']
                        },
                        listeners: {},
                    }]
            }

        ];



        me.on('added', function () {
            //set layout
            console.log('isStarted added()');
          //  start();

        }, me);


        function start() {
            isStarted++;
            console.log('isStarted='+isStarted);
            //if(isStarted!=2)return;
            me.started =false;
            //set layout
            var pf_layout = me.getComponent('pf_layout');
            var cb_portfolioridView = pf_layout.getComponent('cb_portfolioridView');
            var contractPosition = pf_layout.getComponent('contractPosition');
            contractPosition.setValue(me.params.contractPosition);
            var currencyExposure =  pf_layout.getComponent('currencyExposure');
            currencyExposure.setValue(me.params.currencyExposure);
            var floatFormat = pf_layout.getComponent('floatFormat');
            floatFormat.setValue(me.params.floatFormat);
            if (me.params && cb_portfolioridView ) {
          //      cb_portfolioridView.suspendEvents(false);
                cb_portfolioridView.setValue(me.params.layout);
           //     cb_portfolioridView.resumeEvents();
                disablePortfolioridView(me.params.group);
                //  pf_layout.getComponent('showClosedPositions').setValue(me.params.showClosedPositions);
            } else {
                activateColors();
            }

            me.started =true;


        };

        function activateGroups() {
            me.groupsActivated = true;
            var cb_portfolioGroup = Ext.getCmp('cb_portfolioGroup');
            me.started =false;
            if (cb_portfolioGroup){
                cb_portfolioGroup.setValue({pf_group:me.params.group});
            }
            me.started =true;
        }

        var colorsActivated = false;




        me.on('tabchange', function (tabPanel, newCard, oldCard, eOpts) {
         if (newCard.id === 'pf_Group' && !me.groupsActivated) {
             activateGroups();
         } else if (newCard.id === 'pf_Subscribers' ) {
             me.psService.init(function() {
                 me.updateGridSubscribers();
             });
         }
        }, me);

        this.callParent(arguments);
    },

    saveColors:function(tab) {
            var me = this, source = me.down('grid').getSource();
        for(var k in SETTINGS.portfolio.display) {
            tab.params.display[k].color = '#'+source[k + '_color'];
            tab.params.display[k].bkg = '#'+source[k + '_bkg'];
            tab.params.display[k].bold = source[k + '_bold'];
        }
        tab.saveParams(tab);
    },
    saveParams:function (me) {
        if (me.started) {
            DB.setParam("portfolio", me.params);
            WINDOWSMNG.fireEvent('portfolioGridChanged');
        }
    },
// /*
    stopShare: function(view, r, c, obj, e, record) {
        var me = this;
        me.psService.sendCommand('SHARE_PORTFOLIO_CONTENT',
            {PORTFOLIO_ID: record.data.portfolio_id, SHARE_USER: record.data.user,  SHARE: 0},function(rez) {
                if (Array.isArray(rez)) {
                    me.updateGridSubscribers();
                    me.clearPortfolioRequestsDB(rez);
                } else {
                    me.errorMsg (rez);
                }

            });
    },

    updateGridSubscribers: function() {
        var me = this,
            gs = me.items.items[3].items.items[0];
        if (gs) {
            me.psService.sendCommand('PORTFOLIO_CONTENT_SHARES', {}, function(data) {
                if (Array.isArray(data)) {
                    me.ownSharedPortfolios = data;
                    data.forEach(function(d) {
                        me.clearPortfolioRequestsDB(d);
                    });
                } else {
                    me.ownSharedPortfolios = [];
                }
                gs.store.loadData(me.ownSharedPortfolios);
            });
        }
    },
    clearPortfolioRequestsDB: function(rec) {
        var me = this;
        DB.getParam("portfolio_requests").then( function (doc) {
            if (doc && doc.value) {
                var recs = doc.value.filter(function (d) {
                    return rec[0].portfolio_id == d.portfolio_id
                })
                if (recs && recs.length > 0) {
                    recs.forEach( function(r) {
                        var ind = doc.value.indexOf(r);
                        if (ind >= 0) {
                            doc.value.splice(ind, 1);
                        }
                        DB.setParam("portfolio_requests", doc.value);

                    });
                }
            }
            me.psService.messagesTypes1 = doc.value;
        });
    },

    errorMsg : function(msg, title) {
        var xml = $.parseXML(msg);
        if (xml.documentElement.attributes.msg) {
            msg = xml.documentElement.attributes.msg.value;
        } else  if (xml.documentElement.attributes.text) {
            msg = xml.documentElement.attributes.text.value;
        }

        Ext.MessageBox.show({
            title: title || 'ERROR',
            msg: msg,
            buttons: Ext.MessageBox.OK,
            icon: Ext.MessageBox.ERROR
        });
    }
//  */
});
/*
 <row position_id="48" type="1"sector="50101020" country="208" position="10" contracts="10"
 invested="900.000" fee="2.000" invested_pc="900.000" fee_pc="2.000" theo_price="36.350"
 delta="1.000" gamma="0.000" vega="0.000" speed="0.000" charm="0.000" color="0.000" theta="0.000"
 marketPrice="36.350" marketValue="363.500" marketValue_pc="363.500" result="-538.500" result_pc="-538.500" basePrice="36.350"/>

 { boxLabel:STRINGS.get('assetTypeTotal'), name:'underlyingTotal'}, -->contract
 { boxLabel:STRINGS.get('currencyTotal'), name:'currencyTotal'},   -->currency="DKK"
 { boxLabel:STRINGS.get('industryTotal'), name:'industryTotal'},
 { boxLabel:STRINGS.get('sectorTotal'), name:'sectorTotal'},sector=sector
 region="Europe" sub_region
 { boxLabel:STRINGS.get('subregionTotal'), name:'subregionTotal'},
 { boxLabel:STRINGS.get('regionTotal'), name:'regionTotal'},
 { boxLabel:STRINGS.get('total'), name:'total'}

 */