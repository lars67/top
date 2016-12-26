Ext.define("top.view.login.Confirm",{
  "extend": "Ext.panel.Panel",
  requires: [
    'Ext.layout.container.Center',
    'Ext.form.field.Text'
  ],

  layout: 'center',
  bodyCls:'body_bkg',
  items: [{
      bodyStyle: {
          background: '#ffc',
          padding: '20px 20px 80px 20px',
      },
      html: '<h3>Please check your email to confirm your subscription.</h3>'},
      {
    xtype: 'button',
    text: 'Reload',
    handler: function() {
      window.location.reload();
    }
  }],
  initComponent: function() {
    this.callParent();
  }
});
