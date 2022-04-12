Ext.define('top.view.portfolio.plugin.DragDrop', {
    extend: 'Ext.grid.plugin.DragDrop',
    requires:['top.view.portfolio.ComboSearchMultiFields'],
    alias: 'plugin.portfoliodragdrop',
    dragText : '{0} selected portfolio{1}',
    dragZone: {
        onInitDrag: function(x, y) {
            var me = this,
                data = me.dragData,
                view = data.view,
                selectionModel = view.getSelectionModel(),
                record = view.getRecord(data.item);

            // Update the selection to match what would have been selected if the user had
            // done a full click on the target node rather than starting a drag from it
            if (!selectionModel.isSelected(record)) {
                selectionModel.selectWithEvent(record, me.DDMInstance.mousedownEvent);
            }
            data.records = selectionModel.getSelection();
            var tblRow = data.item.rows[0].cloneNode(true);
            Ext.each(tblRow.children, function(td, i){
                if (i>0){
                    tblRow.removeChild(td);
                }
            });
            me.proxy.update(tblRow);
            me.onStartDrag(x, y);
            return true;
        }
    }

})

Ext.define("top.view.portfolio.portfolioManager", {
    extend:'Ext.tab.Panel',
    layout:'fit',
    requires:['top.view.portfolio.portfolioManagerController'],
    controller: 'portfoliomanager',
    bodyPadding: 5,
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },
    listeners: {
        tabchange: 'onTabChange'
    },
    items: [
        {
            xtype:'panel',
            title: 'Portfolios',
            layout:'border',
        items: [
        {
            xtype: 'gridpanel',
            region: 'center',
            autoScroll: true,
              listeners: {
                itemcontextmenu: 'removePortfolio',
              //  itemmouseenter: 'removePortfolio',
                select: 'selectGridRow',
                celldblclick:  'editPortfolio'
            },

            viewConfig: {
                plugins: {
                    ptype: 'portfoliodragdrop',//gridviewdragdrop',
                    ddGroup: 'portDD',
                    enableDrop: false
                },
                cls: 'portfolio-grid',
                getRowClass: function(record) {
                    var rclass =  record.get('type') == 2 ? 'portfolio-summation-row' : 'portfolio-position-row';
                    if (record.get('share') > 0 ) {
                        rclass += ' portfolio_shared_' + record.get('share');
                    }
                    return rclass;
                },
                listeners: {
                    drop: function (node, data, dropRec, dropPosition) {

                    }
                }
            }
        },
        {
            xtype: 'treepanel',
            region: 'east',
            width: '40%',
            rootVisible: false,
            displayField: 'name',
            split: true,
            root: {
                expanded: true
            },
            listeners: {
                itemcontextmenu: 'showTreeContextMenu',
                beforeitemclick: 'beforeItemCollapse'
            },

            viewConfig: {
                plugins: {
                    ptype: 'treeviewdragdrop',
                    ddGroup: 'portDD',
                    enableDrag: false
                },
                getRowClass: function(record, rowIndex, rowParams, store) {
                    return record.get('type') == 2 ? 'portfolio-summation-row' : 'portfolio-position-row';
                },
                listeners: {
                    beforedrop: 'beforeAddToSumComponent'
                }
            }
        },
        {
            xtype: 'panel',
            region: 'north',
            height:70,
            style: {
                'border-bottom': '2px #aaa solid'
            },

            reference: 'top',
           // disabled:true,
           // bodyCls:'x-window-default-mc',
            layout: {
                type: 'hbox',
                align: 'stretch'
            },
            items:[
                {
                    xtype: 'container',
                    border:0,
                    padding: '0',
                    layout:{
                        type:'hbox',
                        pack:'start',
                        align:'bottom'

                    },
                    flex:1,
                    items:[
                        {
                            xtype:'button',
                           // text: 'Add',
                           // margin:5,
                           // width:80,
                            cls: 'x-toolbar-item',
                            iconCls : 'portfolio-summation',
                            handler:'addPortfolio',
                            tooltip:'Add new Portfolio',
                            ui: 'default-toolbar'
                        },
                        {
                            xtype:'checkbox',
                            fieldLabel : '',
                            labelWidth:0,
                            boxLabel: 'Shared',
                            margin: '0 0 0 10',
                            checked: true,
                            width:80,
                            reference: 'useShared',
                            //cls: 'x-toolbar-item',
                            handler:'sharedPortfoliosProcess',
                            tooltip:'Show shared Portfolios',
                        },
                        /*{
                            xtype:'checkboxfield',
                            fieldLabel: 'Shared',
                            reference: 'useShared',
                            handler: 'sharedPortfoliosProcess',
                            width: 250,
                            labelWidth: 150
                        }*/
                       /* {
                            padding:5,
                            xtype: 'combobox',
                            fieldLabel: 'Account',
                            reference:'account',
                            name: 'account',
                            displayField: 'Name',
                            labelWidth:60,
                            width:200,
                            valueField: 'PKid',
                            store: {
                                fields:['PKid', 'Name', 'UserDescription', 'UserAccessRights'],
                                data: []
                            },

                            typeAhead: true,
                            queryMode: 'local',
                            listeners:{
                                beforequery : 'beforequeryHandler',
                                select:'selectAccountHandler',
                                specialkey:'specialkeyAccountHandler'

                            }
                        }*/

                       ]
                },

                {

                    xtype:'image',
                    src:'resources/images/briefcase64.png',
                    padding: '5',
                    width:70
                }
            ]

        }
    ]},
        {
            xtype: 'panel',
            title: 'Requests',
            layout: 'border',

            items: [
                {//from="ed" text="Portfolio content shared" portfolio_id="72" portfolio="EdShare" time="2017-02-23T10:11:29.070"/>
                    region: 'center',
                    xtype: 'gridpanel',
                    tbar: {
                        items: [
                            '<h3 class="settings-header-title">Requests to my portfolios</h3>',
                            {xtype:'tbfill'},
                            {

                                xtype:'image',
                                src:'resources/images/share-button.png',
                                padding: '5',
                                height:70,
                                width:70
                            }
                        ],
                        style: {
                            backgroundColor: '#DDDDDD'
                        }
                    },
                    columns: [{
                        header: 'From',
                        dataIndex: 'from',
                        renderer: function(val, meta, rec) {
                            meta.tdCls = 'portfolio-share'
                            return Ext.String.format('<span style="padding-left:18px">{0}</span>', val);
                        },
                        width: 100,
                    }, {
                        header: 'Portfolio',
                        dataIndex: 'portfolio',
                        width: 120,
                    }, {
                        header: 'Text',
                        dataIndex: 'text',
                        flex: 1,
                    }, {
                        xtype: 'actioncolumn',
                        width: 30,
                        sortable: false,
                        menuDisabled: true,
                        items: [{
                            iconCls: 'icon_delete',
                            tooltip: 'Decline share',
                            handler: 'declineRequest'
                        }]
                    }, {
                        xtype: 'actioncolumn',
                        width: 30,
                        sortable: false,
                        menuDisabled: true,
                        items: [{
                            iconCls: 'icon-accept',
                            tooltip: 'Accept share',
                            handler: 'acceptRequest'
                        }]
                    }],
                    store: {
                        data: [],
                        fields: ['from', 'portfolio', 'text', 'portfolio_id', 'time']
                    },
                    listeners: {},
                }]
        }, {
            xtype: 'panel',
            title: 'Subscribers',
            layout: 'border',
            items: [
                {//portfolio_id="66" name="five" type="1" account_balance="0.0000" accumulate_result="0.0000" share="2"
                    region: 'center',
                    xtype: 'gridpanel',
                    reference: 'gridSubscribers',
                    tbar: {
                        items: [
                            '<h3 class="settings-header-title">Subscribers to my portfolios</h3>',
                {xtype:'tbfill'},
                {

                    xtype:'image',
                    src:'resources/images/people-icon.png',
                    padding: '5',
                    height:70,
                    width:70
                }
                        ],

                        style: {
                            backgroundColor: '#DDDDDD'
                        }
                    },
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
                                handler: 'stopShare'
                            }]
                        }
                    ],
                    store: {
                        data: [],
                        fields: ['portfolio', 'share']
                    },
                    listeners: {},
                }]
        }, {
            xtype: 'panel',
            title: 'Subscriptions',
            layout: 'border',
            items: [
                {//portfolio_id="74" name="Shared3" type="1" currency="USD" user="ed" beta_base="^GDAXI" content_access=
                    region: 'center',
                    xtype: 'gridpanel',
                    reference: 'gridSubscribtion',
                    tbar: {
                        items: [
                            '<h3 class="settings-header-title">My subscriptions</h3>',
                            {
                                xtype:'tbfill'
                            },

                            {
                                xtype:'combosearchmultifields',
                                fieldLabel: 'Portfolios:',
                                searchFields:['user_name', 'name'],
                                labelWidth:70,
                                reference: 'sharedPortfoliosList',
                                valueField: 'portfolio_id',
                                displayField: 'user',
                                minChars:0,
                                anyMatch:true,
                                triggerAction: 'query',
                                width: 200,
                                matchFieldWidth: false,
                                hideTrigger: true,
                                listConfig:{
                                  width: 200,
                                    getInnerTpl: function() {
                                        return '<div style="width:100%; text-align:right;text-overflow: :ellipsis"><b style="float:left;max-width:120px;text-overflow: :ellipsis">{user_name}</b> {name} {currency}</div>';
                                    }
                                },
                                store: {
                                    fields: ['user', 'name', 'currency', 'portfolio_id'],
                                    data:[]
                                },
                                listeners: {
                                    select: 'requestShareHandler',
                                },
                                typeAhead: true,
                                queryMode: 'local',
                                emptyText: 'Type name'
                            }


                        ],
                        style: {
                            backgroundColor: '#DDDDDD'
                        }
                    },
                    columns: [
                        {
                            header: 'Id',
                            dataIndex: 'portfolio_id',
                            width:70,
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
                                tooltip: 'Unsubscribe',
                                handler: 'stopSubscription'
                            }]
                        }
                    ],
                    store: {
                        data: [],
                        fields: ['portfolio', 'share']
                    },
                    listeners: {},
                }

            ]
        }

    ],
    initComponent:function() {
        var me = this;
        me.mixins.basewindow.setWinConfig({
            title: STRINGS.get('portfolio'),
            iconCls: 'icon-portfolio',

            width: 550,
            height: 450,
            animCollapse: false,
            border: false,
            layout: 'fit',
            layoutable: true,
            showLoading: false,
            needSnapshot: true
        });
        me.controller.prepareGrid.call(me.controller);
        this.callParent(arguments);
    }

});
