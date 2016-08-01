
Ext.define("top.view.login.Login",{
	"extend": "Ext.panel.Panel",
	requires: [
		'Ext.layout.container.Center',
		'top.view.login.LoginController',
		'top.view.login.LoginModel',
		'Ext.form.Panel',
		'Ext.button.Button',
		'Ext.form.field.Text'
	],

	alias: 'widget.login',
	"controller": "login-login",
	"viewModel": {
		"type": "login-login"
	},
	layout: 'center',
    bodyCls:'body_bkg',
	items: [{
		title: 'Login',
		width: 320,
        defaultType: 'textfield',
		bodyPadding: 10,
		xtype: 'form',
        frame:true,
		reference: 'login-form',
		items: [{
			xtype: 'textfield',
			name: 'login',
			bind: '{login}',
			fieldLabel: 'Login',
			reference: 'login',
			allowBlank: false,
			enableKeyEvents: true

		}, {
			xtype: 'textfield',
			allowBlank: false,
			reference: 'password',
			fieldLabel: 'Password',
			name: 'password',
			emptyText: '',
			inputType: 'password'
		}],

		buttons: [
			{ text:'Login',
				listeners: {
					click: 'onLoginClick'
				}
			}
		]
	}],


	initComponent: function() {


		this.callParent();
	}

});
