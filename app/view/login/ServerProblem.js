Ext.define("top.view.login.ServerProblem",{
	"extend": "Ext.panel.Panel",
	requires: [
		'Ext.layout.container.Center',
		'Ext.form.Panel',
		'Ext.button.Button',
		'Ext.form.field.Text'
	],

	alias: 'widget.serverproblem',
	layout: 'center',
	bodyCls:'body_bkg',
	header: false,
	height:0,
	listeners : {
		afterrender: {
			fn: function() {
				Ext.create('top.ux.window.Notification', {
					title: 'Error',
					position: 't',
					iconCls: 'ux-notification-icon-information',
					autoClose: false,
					paddingY : 200,
					spacing: 30,
					html: 'Cannot connect to servers. <br>\
						Please try again later or contact your administrator',
					listeners: {
						'beforerender': function(){
							/*if (WINDOWSMNG.soundConfirmation) {
							 var sound = document.getElementById('rlBeep');
							 sound.currentTime = 0;
							 sound.play();
							 }*/
						}
					}
				}).show(); },
			delay: 100

		}
	},

	initComponent: function() {
	this.callParent();

	}

});
