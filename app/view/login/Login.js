
Ext.define("top.view.login.Login",{
	"extend": "Ext.panel.Panel",
	requires: [
		'Ext.layout.container.Center',
		'top.view.login.LoginController',
		'top.view.login.LoginModel',
		'top.view.login.Confirm',
		'top.view.login.SignIn',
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
  	reference: 'login-form',
		items: [
			{
				xtype: 'displayfield',
				name: 'displayfield1',
				fieldLabel: '',
				labelWidth:0,

				reference: 'error',
				hidden: true
			},

			{
			xtype: 'textfield',
			name: 'login',
			bind: '{login}',
			fieldLabel: 'Login',
			reference: 'login',
			allowBlank: false,
			enableKeyEvents: true,
			listeners: {
				keypress : 'clearErrorText'
			}

		}, {
			xtype: 'textfield',
			allowBlank: false,
			reference: 'password',
			fieldLabel: 'Password',
			name: 'password',
			emptyText: '',
			inputType: 'password',
				listeners: {
					keypress : 'clearErrorText'
				}
			}],

		buttons: [
			{ text:'Login',
				listeners: {
					click: 'onLoginClick'
				}
			},
			'or',
			{ text:'Register',
				listeners: {
					click: 'onSignInClick'
				},

				style:'background-color:#888'
			}
		]
	}],


	initComponent: function() {


		this.callParent();
	}

});
