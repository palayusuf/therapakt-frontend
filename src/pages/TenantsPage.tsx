import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Form, Input, Select, Space, message, Tag, Empty, Modal, Spin } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { tenantService, type TenantDto, type CreateTenantRequest, type PageResult } from '../services/tenantService';

const { Option } = Select;

const TenantsPage: React.FC = () => {
  const [data, setData] = useState<TenantDto[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [form] = Form.useForm<CreateTenantRequest>();
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [total, setTotal] = useState<number>(0);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const load = async (p = page, s = pageSize) => {
    try {
      setLoading(true);
      const resp: PageResult<TenantDto> = await tenantService.list({ page: p, size: s, sort: 'createdAt,desc' });
      setData(resp.content || []);
      setTotal(resp.totalElements || 0);
      setPage(resp.number || 0);
      setPageSize(resp.size || s);
    } catch (e: any) {
      message.error(e?.message || 'Tenant listesi yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const onCreate = async (values: CreateTenantRequest) => {
    try {
      setCreating(true);
      await tenantService.create(values);
      message.success('Tenant oluşturuldu');
      form.resetFields();
      await load(0, pageSize);
    } catch (e: any) {
      message.error(e?.message || 'Tenant oluşturulamadı');
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => { void load(page, pageSize); }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    const started = Date.now();
    await load(page, pageSize);
    const elapsed = Date.now() - started;
    const minDuration = 2000; // ms
    const remaining = Math.max(0, minDuration - elapsed);
    if (remaining > 0) {
      await new Promise((res) => setTimeout(res, remaining));
    }
    setRefreshing(false);
  };

  const columns: ColumnsType<TenantDto> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 90 },
    { title: 'Ad', dataIndex: 'name', key: 'name' },
    { title: 'Tür', dataIndex: 'tenantType', key: 'tenantType' },
    { title: 'Aktif', dataIndex: 'isActive', key: 'isActive', render: (v: boolean) => v ? <Tag color="green">Aktif</Tag> : <Tag color="red">Pasif</Tag> },
    { title: 'Oluşturulma', dataIndex: 'createdAt', key: 'createdAt', render: (v?: string) => v ? new Date(v).toLocaleString() : '-' },
    { title: 'Pasife Alınma', dataIndex: 'updatedAt', key: 'updatedAt', render: (_: string, r: TenantDto) => r.isActive ? '-' : (r.updatedAt ? new Date(r.updatedAt).toLocaleString() : '-') },
    {
      title: 'İşlem', key: 'actions', width: 140,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            onClick={async () => {
              try {
                setLoading(true);
                await tenantService.update(r.id, { isActive: !r.isActive });
                message.success(`Tenant ${r.isActive ? 'pasif' : 'aktif'} edildi`);
                await load(page, pageSize);
              } catch (e: any) {
                message.error(e?.message || 'Güncelleme başarısız');
              } finally {
                setLoading(false);
              }
            }}
          >
            {r.isActive ? 'Pasif Yap' : 'Aktif Yap'}
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={onCreate}>
          <Form.Item
            name="name"
            rules={[{ required: true, message: 'Name gerekli' }]}
          >
            <Input placeholder="Tenant name" />
          </Form.Item>
          <Form.Item name="tenantType" initialValue="TRIAL">
            <Select style={{ width: 150 }}>
              <Option value="TRIAL">TRIAL</Option>
              <Option value="PREMIUM">PREMIUM</Option>
            </Select>
          </Form.Item>
          {/* Website alanını oluşturma formundan kaldırdık; opsiyonel olduğu için sonradan güncellenebilir. */}
          <Form.Item name="description">
            <Input placeholder="Description (opsiyonel)" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={creating}>Create</Button>
              <Button onClick={handleRefresh} loading={loading}>Refresh</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card>
        {(!data || data.length === 0) && !loading ? (
          <Empty description="Kayıtlı tenant bulunamadı" />
        ) : (
          <Table<TenantDto>
            rowKey={(r) => String(r.id)}
            dataSource={data}
            columns={columns}
            loading={loading}
            pagination={{
              current: page + 1,
              pageSize: pageSize,
              total: total,
              onChange: (current, size) => {
                // AntD pages are 1-based; backend expects 0-based
                setPage(current - 1);
                setPageSize(size ?? 10);
                void load(current - 1, size ?? pageSize);
              }
            }}
          />
        )}
      </Card>
      <Modal
        open={refreshing}
        footer={null}
        closable={false}
        centered
        title="Yükleniyor"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Spin />
          <span>Lütfen bekleyin, veriler yenileniyor…</span>
        </div>
      </Modal>
    </div>
  );
};

export default TenantsPage;
