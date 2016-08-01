/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.option.Option', {
    extend: 'Ext.Container',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },

    requires: [
        'Ext.layout.container.Fit',
        'top.view.option.OptionController',
        'top.view.option.OptionModel'
    ],

    /*
    Uncomment to give this component an xtype
    xtype: 'option',
    */

    viewModel: {
        type: 'option'
    },

    controller: 'option',

    items: [
        /* include child components here */
    ],
    initComponent: function() {
        this.mixins.basewindow.setWinConfig({
            width:800,
            height:600,
            iconCls:'icon-stock',
            animCollapse:false,
            border:false,
            needSnapshot:true,
            showLoading: false,// this.showLoading,
            layoutable:true,
            isWindowed:true,
            title: STRINGS.get('options'),
            layout:'fit'
        })
        this.callParent(arguments);

    }
});