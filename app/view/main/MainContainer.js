Ext.define('top.view.main.MainContainer', {
	extend: 'Ext.container.Container',

	requires: [
		'Ext.layout.container.Absolute'
	],

	layout:'absolute',
	onPosition: function() {
		//this.callParent(arguments);
		//this.repositionFloatingItems();
	},
	onResize: function() {
		//this.callParent(arguments);
		//this.repositionFloatingItems();
	}
});