Ext.define("top.view.login.SignIn",{
  "extend": "Ext.panel.Panel",
  requires: [
    'Ext.layout.container.Center',
    'top.view.login.SignInController',
   // 'top.view.login.LoginModel',
    'Ext.form.Panel',
    'Ext.button.Button',
    'Ext.form.field.Text'
  ],

  alias: 'widget.login',
 "controller": "login-signin",
  //"viewModel": {
  //  "type": "login-signin"
  //},
  layout: 'center',
  bodyCls:'body_bkg',
  items: [{
    title: 'Register',
    width: 320,
    defaultType: 'textfield',
    bodyPadding: 10,
    xtype: 'form',
    reference: 'signinForm',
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
        //bind: '{login}',
        fieldLabel: 'Login',
        reference: 'login',
        allowBlank: false,
        enableKeyEvents: true,
        listeners: {
          keypress : 'clearErrorText'
        }

      },
    {
      xtype: 'textfield',
      name: 'firstName',
      fieldLabel: 'First Name',
      allowBlank: false,
      enableKeyEvents: true,
      listeners: {
        keypress : 'clearErrorText'
      }
    },
      {
        xtype: 'textfield',
        name: 'lastName',
        fieldLabel: 'Last Name',
        allowBlank: false,
        enableKeyEvents: true,
        listeners: {
          keypress : 'clearErrorText'
        }
      },
      {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'password',
        fieldLabel: 'Password',
        name: 'password',
        itemId: 'password',
        emptyText: '',
        inputType: 'password',
        listeners: {
          keypress : 'clearErrorText',
          validitychange: 'validateField',
          blur: 'validateField'
        }
      }, {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'password2',
        fieldLabel: 'Repeat Password',
        name: 'password2',
        emptyText: '',
        inputType: 'password',
        initialPassField: 'password',
        vtype: 'password',
        listeners: {
          keypress : 'clearErrorText',

        }
      },
      , {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'email',
        fieldLabel: 'EMail',
        name: 'email',
        vtype: 'email',
        emptyText: '',
        inputType: 'email',
        listeners: {
          keypress : 'clearErrorText'
        }
      }],

    buttons: [
      { text:'Register',
        listeners: {
          click: 'onSignInClick'
        }
      },
    ]
  }],


  initComponent: function() {
    Ext.util.Cookies.clear("user_login");
    localStorage.removeItem('user-token');


    this.callParent();
  }

});
/*https://gist.github.com/bjanderson/075fadfccdd12623ab935e57eff58eb4*/