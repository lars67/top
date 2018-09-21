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
	onResize: function( width, height, oldWidth, oldHeight) {
		var me = this;
			//this.callParent(arguments);
		//this.repositionFloatingItems();
//    if (oldWidth) {
  //    me.refreshScroll();
   // }
    if (me.hasListeners.resize) {
      me.fireEvent('resize', me, width, height, oldWidth, oldHeight);
    }
	}
});