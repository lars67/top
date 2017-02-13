Ext.define('top.view.portfolio.plugin.DragDrop', {
    extend: 'Ext.grid.plugin.DragDrop',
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
    extend:'Ext.panel.Panel',
    layout:'border',
    requires:['top.view.portfolio.portfolioManagerController'],
    controller: 'portfoliomanager',
    bodyPadding: 5,
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },
    items: [
        {
            xtype: 'gridpanel',
            region: 'center',
            listeners: {
                itemcontextmenu: 'removePortfolio',
                select: 'selectGridRow',
                celldblclick:  'editPortfolio'
            },
            viewConfig: {
                plugins: {
                    ptype: 'portfoliodragdrop',//gridviewdragdrop',
                    ddGroup: 'portDD',
                    enableDrop: false
                },
                getRowClass: function(record) {
                    var rclass =  record.get('portfolio_type') == 2 ? 'portfolio-summation-row' : 'portfolio-position-row';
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
                    return record.get('portfolio_type') == 2 ? 'portfolio-summation-row' : 'portfolio-position-row';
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
                    padding: '0 10',
                    layout:{
                        type:'vbox',
                        pack:'center'

                    },
                    flex:1,
                    items:[
                        {
                            xtype:'button',
                            text: 'Add',
                            margin:5,
                            width:80,
                            cls: 'x-toolbar-item',
                            iconCls : 'portfolio-summation',
                            handler:'addPortfolio',
                            tooltip:'Add new Portfolio',
                            ui: 'default-toolbar'
                        },
                        {
                            xtype:'button',
                            text: 'Share',
                            width:80,
                            margin:5,
                            enableToggle: true,
                            reference: 'useShared',
                            cls: 'x-toolbar-item',
                            iconCls : 'portfolio-shared',
                            handler:'sharedPortfoliosProcess',
                            tooltip:'Show shared Portfolios',
                            ui: 'default-toolbar'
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
