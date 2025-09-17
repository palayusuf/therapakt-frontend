import React, { useState, useEffect } from 'react';
import { Table, Card, Button, Tag, Typography, Alert, Spin } from 'antd';
import { ReloadOutlined, UserOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import clientApi from '../services/apiService';

const { Title } = Typography;

// Client interface'ini burada tanımlayalım
interface Client {
  id: string;
  firstName: string;
  lastName: string;
  gender: string;
  birthDate: string;
  birthYear: number;
  age?: number;
}

const ClientList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Component mount olduğunda client'ları yükle
  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await clientApi.getAllClients();
      setClients(data);
    } catch (err) {
      setError(t('clientList.loadingError') + ' ' + (err as Error).message);
      console.error('Error loading clients:', err);
    } finally {
      setLoading(false);
    }
  };

  // Tarih formatı
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-US';
    return date.toLocaleDateString(locale);
  };

  // Tablo kolonları
  const columns: ColumnsType<Client> = [
    {
      title: t('clientList.columns.name'),
      key: 'name',
      render: (_, record) => (
        <span style={{ fontWeight: 500 }}>
          {record.firstName} {record.lastName}
        </span>
      ),
    },
    {
      title: t('clientList.columns.gender'),
      dataIndex: 'gender',
      key: 'gender',
      render: (gender: string) => {
        const translatedGender = t(`clientList.genders.${gender}`);
        return (
          <Tag color={gender === 'male' ? 'blue' : 'pink'}>
            {translatedGender}
          </Tag>
        );
      },
    },
    {
      title: t('clientList.columns.birthDate'),
      dataIndex: 'birthDate',
      key: 'birthDate',
      render: (date: string) => formatDate(date),
    },
    {
      title: t('clientList.columns.age'),
      dataIndex: 'age',
      key: 'age',
      render: (age: number) => <span>{age}</span>,
    },
    {
      title: t('clientList.columns.caregiver'),
      dataIndex: 'caregiver',
      key: 'caregiver',
      render: (caregiver: any, record: any) => {
        if (record.isMinor && caregiver) {
          // 18 yaş altı ve caregiver var
          return (
            <span>
              {caregiver.firstName} {caregiver.lastName}
            </span>
          );
        } else if (!record.isMinor || !caregiver) {
          // Yetişkin veya caregiver yok (kendisi)
          return (
            <span>
              {record.firstName} {record.lastName}
            </span>
          );
        }
        return '-';
      },
    },
  ];

  return (
    <Card>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16
      }}>
        <Title level={3} style={{ margin: 0 }}>
          <UserOutlined /> {t('clientList.title')} ({clients.length})
        </Title>
        <Button
          type="primary"
          icon={<ReloadOutlined />}
          onClick={loadClients}
          loading={loading}
        >
          {t('clientList.refresh')}
        </Button>
      </div>

      {error && (
        <Alert
          message={t('clientList.error')}
          description={error}
          type="error"
          showIcon
          closable
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" danger onClick={loadClients}>
              {t('clientList.tryAgain')}
            </Button>
          }
        />
      )}

      <Table
        columns={columns}
        dataSource={clients}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) =>
            `${range[0]}-${range[1]} / ${total} ${t('clientList.totalText')}`,
        }}
        locale={{
          emptyText: t('clientList.emptyText')
        }}
      />
    </Card>
  );
};

export default ClientList;
