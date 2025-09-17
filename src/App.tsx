import { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Typography, ConfigProvider } from 'antd';
import { UserOutlined, TeamOutlined, DashboardOutlined, SettingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import trTR from 'antd/locale/tr_TR';
import enUS from 'antd/locale/en_US';
// import ClientList from './components/ClientList';
import ClientsPage from './pages/ClientsPage';
import LanguageSwitcher from './components/LanguageSwitcher';
import 'antd/dist/reset.css';
import { Button } from 'antd';
import { useAuth0 } from '@auth0/auth0-react';
import { useRoles } from './auth/useRoles';
import TenantsPage from './pages/TenantsPage';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

function App() {
  const { t, i18n } = useTranslation();
  const [selectedKey, setSelectedKey] = useState('/');
  const [collapsed, setCollapsed] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language);

  // Dil değişikliklerini dinle
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      setCurrentLanguage(lng);
    };

    i18n.on('languageChanged', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, [i18n]);

  // Ant Design locale'ini dile göre ayarla
  const antdLocale = currentLanguage === 'tr' ? trTR : enUS;

  const { loginWithRedirect, logout, isAuthenticated, isLoading } = useAuth0();
  const { hasRole, roles } = useRoles();
  const effectiveAuthenticated = isAuthenticated || (roles && roles.length > 0) || (typeof window !== 'undefined' && (window as any).authReady);

  const handleLogout = () => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('AUTH0_ACCESS_TOKEN');
        (window as any).authReady = false;
        (window as any).getAccessToken = undefined;
        window.dispatchEvent(new Event('auth-cleared'));
      }
    } catch {}
    logout({ logoutParams: { returnTo: window.location.origin } });
  };

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: t('navigation.home'),
    },
    // Show Clients only for TENANT_ADMIN or ROOT_ADMIN
    ...(hasRole('TENANT_ADMIN') || hasRole('ROOT_ADMIN') ? [{
      key: '/clients',
      icon: <TeamOutlined />,
      label: t('navigation.clientManagement'),
    }] : []),
    // Show Tenants only for ROOT_ADMIN (in PROD). In DEV, show for any authenticated user to ease diagnosis.
    ...((hasRole('ROOT_ADMIN') || (import.meta.env?.DEV && effectiveAuthenticated)) ? [{
      key: '/tenants',
      icon: <TeamOutlined />,
      label: 'Tenants',
    }] : []),
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: t('navigation.dashboard'),
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: t('navigation.settings'),
    },
  ];

  const renderContent = () => {
    switch (selectedKey) {
      case '/clients':
        if (!effectiveAuthenticated && !isLoading) {
          return (
            <div style={{ padding: 24 }}>
              <p>{t('auth.loginRequired', { defaultValue: 'Bu içeriği görmek için giriş yapın.' })}</p>
              <Button type="primary" onClick={() => loginWithRedirect()}>{t('auth.login', { defaultValue: 'Giriş Yap' })}</Button>
            </div>
          );
        }
        if (!(hasRole('TENANT_ADMIN') || hasRole('ROOT_ADMIN'))) {
          return <div style={{ padding: 24 }}>{t('auth.notAuthorized', { defaultValue: 'Bu sayfayı görüntüleme yetkiniz yok.' })}</div>;
        }
        return <ClientsPage />;
      case '/tenants':
        if (!effectiveAuthenticated && !isLoading) {
          return (
            <div style={{ padding: 24 }}>
              <p>{t('auth.loginRequired', { defaultValue: 'Bu içeriği görmek için giriş yapın.' })}</p>
              <Button type="primary" onClick={() => loginWithRedirect()}>{t('auth.login', { defaultValue: 'Giriş Yap' })}</Button>
            </div>
          );
        }
        if (!hasRole('ROOT_ADMIN')) {
          return <div style={{ padding: 24 }}>{t('auth.notAuthorized', { defaultValue: 'Bu sayfayı görüntüleme yetkiniz yok.' })}</div>;
        }
        return <TenantsPage />;
      case '/dashboard':
        return (
          <div style={{ padding: 24 }}>
            <h2>{t('pages.dashboard.title')}</h2>
            <p>{t('pages.dashboard.comingSoon')}</p>
          </div>
        );
      case '/settings':
        return (
          <div style={{ padding: 24 }}>
            <h2>{t('pages.settings.title')}</h2>
            <p>{t('pages.settings.comingSoon')}</p>
          </div>
        );
      default:
        return (
          <div style={{ padding: 24 }}>
            <div style={{
              backgroundColor: '#f0f9ff',
              border: '1px solid #0ea5e9',
              borderRadius: '8px',
              padding: '24px',
              marginBottom: '24px'
            }}>
              <h1 style={{
                color: '#0369a1',
                marginBottom: '16px',
                fontSize: '28px'
              }}>
                {t('pages.home.title')}
              </h1>
              <p style={{
                color: '#0369a1',
                fontSize: '16px',
                margin: 0
              }}>
                {t('pages.home.subtitle')}
              </p>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '24px'
            }}>
              <div style={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '24px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ color: '#1f2937', marginBottom: '12px' }}>
                  {t('pages.home.clientManagementTitle')}
                </h3>
                <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                  {t('pages.home.clientManagementDesc')}
                </p>
                <button
                  onClick={() => setSelectedKey('/clients')}
                  style={{
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  {t('pages.home.clientListButton')}
                </button>
              </div>

              <div style={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '24px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ color: '#1f2937', marginBottom: '12px' }}>
                  📊 Dashboard
                </h3>
                <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                  {t('pages.dashboard.description')}
                </p>
                <button
                  onClick={() => setSelectedKey('/dashboard')}
                  style={{
                    backgroundColor: '#10b981',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Dashboard →
                </button>
              </div>

              <div style={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '24px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ color: '#1f2937', marginBottom: '12px' }}>
                  ⚙️ Ayarlar
                </h3>
                <p style={{ color: '#6b7280', marginBottom: '16px' }}>
                  {t('pages.settings.description')}
                </p>
                <button
                  onClick={() => setSelectedKey('/settings')}
                  style={{
                    backgroundColor: '#8b5cf6',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Ayarlar →
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <ConfigProvider locale={antdLocale}>
      <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
        width={250}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid #f0f0f0'
        }}>
          <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
            {collapsed ? '🏥' : '🏥 TheraPakt'}
          </Title>
        </div>
        <Menu
          theme="light"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => setSelectedKey(key)}
        />
      </Sider>

      <Layout>
        <Header style={{
          padding: '0 24px',
          background: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #f0f0f0'
        }}>
          <Title level={4} style={{ margin: 0 }}>
            {menuItems.find(item => item.key === selectedKey)?.label || t('navigation.home')}
          </Title>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <LanguageSwitcher />
            {/* Debug/visibility: show roles */}
            <span style={{ fontSize: 12, color: '#888' }}>Roles: {roles && roles.length ? roles.join(', ') : '—'}</span>
            {isLoading ? (
              <span style={{ fontSize: 12, color: '#888' }}>Yükleniyor…</span>
            ) : !effectiveAuthenticated ? (
              <Button type="primary" onClick={() => loginWithRedirect()}>
                {t('auth.login', { defaultValue: 'Giriş Yap' })}
              </Button>
            ) : (
              <Button onClick={handleLogout}>
                {t('auth.logout', { defaultValue: 'Çıkış Yap' })}
              </Button>
            )}
            <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#1890ff' }} />
          </div>
        </Header>

        <Content style={{
          margin: 0,
          background: '#f5f5f5',
          minHeight: 'calc(100vh - 64px)'
        }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
    </ConfigProvider>
  );
}

export default App;
