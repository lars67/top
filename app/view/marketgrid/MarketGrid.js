/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.marketgrid.MarketGrid', {
    extend: 'Ext.Container',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },

    requires: [
        'Ext.button.Button',
        'Ext.form.field.ComboBox',
        'Ext.form.field.Number',
        'Ext.grid.Panel',
        'Ext.layout.container.Fit',
        'Ext.layout.container.HBox',
        'Ext.button.Segmented',

        'top.view.marketgrid.MarketGridController',
        'top.view.marketgrid.MarketGridModel',
        'top.view.order.orderWin',
        'top.store.YahooLookupStore',
        'top.components.SymbolLookupCombobox'
    ],


    showToolbar:true,
    canAddTabs:true,
    isWindowed:true,
    viewModel: {
        type: 'marketgrid'
    },

    controller: 'marketgrid',

    layout:{
        type: 'border',

    },


    items: [

        {
            //flex:1,
            titleCollapse: true,
            xtype: 'grid',
            region: 'center',
            bind: {
                store: '{Symbols}'
            },

            viewConfig: {
                plugins: {
                    ptype: 'gridviewdragdrop',
                    dragGroup: 'GridDD',
                 //   dropGroup: 'GridDD'

                },
                preserveScrollOnRefresh: true,
                preserveScrollOnReload: true,
                markDirty: false,
                loadMask: true,
                trackOver: false,
                allowCopy: true,
                copy: true,
            }



        }
    ],





    initComponent: function() {
        var me = this;

        this.mixins.basewindow.setWinConfig({
            width:800,
            height:600,
            iconCls:'icon-stock',
            animCollapse:false,
            border:false,
            needSnapshot:true,
            showLoading: this.showLoading,
            layoutable:true,
            isWindowed:true,
            title: STRINGS.get('marketGrid'),
            layout:'fit'


        });

        var gridObj =  this.items[0];
        gridObj.tbar = {
            hidden: !me.showToolbar,
            items: [
                {
                    xtype:'button',
                    hidden: !me.canAddTabs,
                    text:null,
                    iconCls:'icon_add',
                    scale: 'small',
                    tooltip:STRINGS.get('addNewTab'),
                    handler: me.controller.addNewTab,
                    scope: me.controller
                },


        {
                    
                    xtype: 'segmentedbutton',
                    reference: 'gridtabs',
                    items:  me.controller.prepareTabs(),
                    listeners: {
                        toggle: me.controller.toggleGridTab,
                        scope:me.controller
                    }
                },
            {
                    xtype:'tbfill' },
                {
                    xtype:'button',
                    enableToggle: true,
                    scale: 'small',
                    tooltip:STRINGS.get('forex') +' filter',
                    text:null,
                    reference: 'btnForexic',
                    iconCls:'icon-dollar',
                    componentCls: 'dynamic-button',
                    hidden:true,//!me.isWindowed,
                    scope: me.controller,
                    handler: function (btn) {
                        me.controller.setForex(btn.pressed);
                    }
                },

                {
                    fieldLabel: '',
                    hidden: !me.canAddTabs,
                    store: {type:'iexlookup'},
                    viewModel: 'marketgrid',
                    xtype: 'symbollookup',
                    emptyText: 'Lookup',
                    typeAhead: true,
                    reference: 'lookupSymbol',
                    minChars: 2,
                    queryMode: 'local',
                    forceSelection: true,
                    triggerAction: 'all',
                    selectOnFocus:true,
                    hideTrigger: true,
                    displayField: 'name',
                    valueField: 'name',
                    labelWidth: 10,
                    width: 100,
                    matchFieldWidth: false,
                  /*  primaryFilter: {
                        filterFn: function(candidateRecord) {
                            var value = this.getValue();
                            $re = '/'+value+'/i';
                            return match('/'+value+'/i'$re, $str, $matches, PREG_OFFSET_CAPTURE, 0);

// Print the entire match result
                            var_dump($matches);
                            return candidateRecord.get('stateName', value, true) ||
                                Ext.String.startsWith(candidateRecord.get('abbreviation', value, true);
                        }
                    }*/
                    listConfig: {
                        loadingText: 'Searching...',
                        emptyText: 'No matching posts found.',
                        width: 450,
                        getInnerTpl: function () {

                            return '<div style="display:table;width:100%" class="top_symbol_lookup_{exch}">'+
                                '<div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;text-overflow: ellipsis;overflow:hidden;white-space:nowrap;dispaly:table-cell; width:80px">{symbol}</div>' +
                                '<div style="text-overflow: ellipsis;overflow:hidden;display:table-cell;text-align:left;white-space: nowrap;width: 200px;min-width:200px;max-width:200px">{name}</div>' +
                                '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">' +
                                    //'<img src="resources/images/yahoo.jpg" style="display:{fix}"/>{server}</div>' +
                                '<svg viewBox="0 0 5 5" style="{groupHide};width: 1.5625rem; height: 1.5625rem; margin-right: 0.625rem; vertical-align: middle; background-color: rgb(255, 210, 110);"><path d="M0,0v5h5V0H0z M4,4H2V3H1V1h3V4z" fill="#ffa200"></path></svg>{server}</div>' +
                                '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">{exch}</div></div>';

                       //     return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{symbol}</div><div style="text-overflow: ellipsis;overflow:hidden;white-space:nowrap;padding;float:left;width:200px">{name}</div><div style="overflow:hidden;float:right;width:80px;color:#BBB;text-align:right">{exch}</span></div></div>';

                        }

                    },
                    listeners: {
                        select: 'lookupSymbolHandler',
                        collapse:  'collapseLookupSymbolHandler',
                        beforequery:'beforequeryLookupSymbol'
                        /*keyup: {
                            fn: 'directInputSymbolHandler',
                            element: 'inputEl'
                        }*/
                    }
                },
                {
                    xtype: 'button',
                    hidden:true,
                    handler: 'testChanges'
                },
                {
                    xtype: 'button',
                    hidden:true,
                    handler: 'testFocus'
                },

                {
                    xtype: 'button',
                    text:'Add Group',
                    hidden: !me.canAddTabs,
                    handler: 'chooseGroup'
                },
                {
                    xtype: 'button',
                    text:'Clear',
                    hidden: !me.canAddTabs,
                    handler: 'clear'
                },
                {
                    xtype:'button',
                    enableToggle: true,
                    scale: 'small',
                    tooltip:STRINGS.get('master'),
                    text:null,
                    reference: 'btnDynamic',
                    iconCls:'icon-master',
                    componentCls: 'dynamic-button',
                    hidden:!me.isWindowed,
                    scope: me.controller,
                    handler: function (btn) {
                        me.controller.setDynamic(btn.pressed);
                    }
                }
            ]

        };



        gridObj.columns = me.controller.prepareGridColumns();
        gridObj.listeners = {
            select: me.controller.selectGridRow,
            containerclick: me.controller.containerClick,
            rowclick: me.controller.containerClick,
            scope: me.controller
        };

        gridObj.viewConfig.listeners ={
            beforedrop: {scope: me.controller, fn: me.controller.cellBeforeDrop},
            drop: {scope: me.controller, fn: me.controller.cellDrop},
            itemcontextmenu: {scope: me.controller, fn: me.controller.cellContextMenuHandler},
            celldblclick: {scope: me.controller, fn: me.controller.cellDblClick}
        };
        this.callParent(arguments);
        Ext.defer(function() {
            me.controller.setTab(0);
        }, 500);

    }
});