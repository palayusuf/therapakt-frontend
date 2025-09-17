import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Table, Button, Form, Space, message, Select, DatePicker, Row, Col, Modal, Input, Tooltip, Popconfirm, Descriptions, Drawer, Spin } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import clientApi from '../services/apiService';
import { personService, type PersonSummary } from '../services/personService';

interface Client {
  id: string;
  tenantId?: number;
  firstName: string;
  lastName: string;
  gender: string;
  birthDate: string;
  birthYear: number;
  age?: number;
  caregiver?: {
    id: string;
    firstName: string;
    lastName: string;
    gender: string;
  } | null;
  isMinor?: boolean;
}

const ClientsPage: React.FC = () => {
  const [form] = Form.useForm<{ personId: string; caregiverId?: string }>();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<Client[]>([]);
  const [caregiverOptions, setCaregiverOptions] = useState<PersonSummary[]>([]);
  const searchTimer = useRef<number | null>(null);
  const [clientCreateForm] = Form.useForm<{ firstName: string; lastName: string; birthDate?: any; gender?: string; caregiverId?: string }>();
  const [showClientModal, setShowClientModal] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selected, setSelected] = useState<Client | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isMinor, setIsMinor] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const list = await clientApi.getAllClients({ page: 0, size: 20, sort: 'createdAt,desc' });
      setData(list);
    } catch (e: any) {
      message.error(e?.message || 'Client listesi yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const onCreate = async (values: { firstName: string; lastName: string; birthDate?: any; gender?: string; caregiverId?: string }) => {
    try {
      setSubmitting(true);
      // 1) Önce person oluştur (inline)
      const bd = values.birthDate ? values.birthDate.format('YYYY-MM-DD') : undefined;
      const createdPerson = await personService.create(values.firstName, values.lastName, bd, values.gender);
      // 2) Ardından client oluştur
      const created = await clientApi.createClientByIds(createdPerson.id, values.caregiverId || undefined);
      message.success(`Client oluşturuldu: ${created.firstName} ${created.lastName}`);
      form.resetFields();
      clientCreateForm.resetFields();
      setShowClientModal(false);
      await load();
    } catch (e: any) {
      const raw = String(e?.message || '');
      if (raw.includes('Caregiver must be adult')) {
        message.error('Veli 18 yaşından büyük olmalıdır. Lütfen 18+ bir kişiyi veli olarak seçin.');
      } else if (raw.includes('Caregiver birth date is required')) {
        message.error('Veli bilgisi için doğum tarihi gerekli. Lütfen doğum tarihi olan bir kişiyi veli olarak seçin.');
      } else if (raw.includes('Minor client requires a caregiver')) {
        message.error('18 yaş altı için veli/caregiver seçimi zorunludur.');
      } else {
        message.error(raw.replace(/^Error:\s*/, '') || 'Client oluşturulamadı');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    try {
      setLoading(true);
      await clientApi.deleteClient(id);
      message.success('Client silindi');
      await load();
    } catch (e: any) {
      message.error(e?.message?.replace(/^Error:\s*/, '') || 'Client silinemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    const started = Date.now();
    await load();
    const elapsed = Date.now() - started;
    const minDuration = 2000;
    const remaining = Math.max(0, minDuration - elapsed);
    if (remaining > 0) await new Promise((res) => setTimeout(res, remaining));
    setRefreshing(false);
  };

  useEffect(() => { void load(); }, []);

  const debouncedSearch = (fn: (q: string) => void) => (q: string) => {
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    // @ts-ignore
    searchTimer.current = window.setTimeout(() => fn(q), 300);
  };

  // caregiver arama için mevcut person listesi kullanılacak

  const searchCaregivers = useMemo(() => debouncedSearch(async (q: string) => {
    try {
      const resp = q ? await personService.search(q, 0, 10) : await personService.list(0, 10);
      setCaregiverOptions(resp.content || []);
    } catch (e: any) {
      // silent
    }
  }), []);

  // Doğum tarihine göre 18 yaş kontrolü
  const watchedBirth = Form.useWatch('birthDate', clientCreateForm);
  useEffect(() => {
    if (watchedBirth) {
      try {
        const birth = watchedBirth.startOf('day');
        const today = (window as any).dayjs ? (window as any).dayjs() : null;
        // dayjs yoksa native hesapla
        if (!today) {
          const bd = new Date(birth.format('YYYY-MM-DD'));
          const now = new Date();
          let age = now.getFullYear() - bd.getFullYear();
          const m = now.getMonth() - bd.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < bd.getDate())) age--;
          setIsMinor(age < 18);
        } else {
          const age = today.diff(birth, 'year');
          setIsMinor(age < 18);
        }
      } catch {
        setIsMinor(false);
      }
    } else {
      setIsMinor(false);
    }
  }, [watchedBirth]);

  const columns: ColumnsType<Client> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 240 },
    { title: 'Ad', key: 'name', render: (_, r) => `${r.firstName} ${r.lastName}` },
    { title: 'Cinsiyet', dataIndex: 'gender', key: 'gender' },
    { title: 'Doğum Tarihi', dataIndex: 'birthDate', key: 'birthDate' },
    { title: 'Yaş', dataIndex: 'age', key: 'age' },
    { title: 'Veli', key: 'caregiver', render: (_, r) => r.caregiver ? `${r.caregiver.firstName} ${r.caregiver.lastName}` : (r.isMinor ? '-' : 'Kendisi') },
    {
      title: 'İşlemler', key: 'actions', width: 140,
      render: (_, r) => (
        <Space>
          <Button size="small" onClick={() => { setSelected(r); setShowDetail(true); }}>Detay</Button>
          <Popconfirm
            title={`"${r.firstName} ${r.lastName}" adlı hastayı silmek istiyor musunuz?`}
            okText="Evet"
            cancelText="Hayır"
            onConfirm={() => onDelete(r.id)}
          >
            <Button size="small" danger loading={loading}>Sil</Button>
          </Popconfirm>
        </Space>
      )
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" onClick={() => setShowClientModal(true)}>Client Oluştur</Button>
        <Tooltip title="Listeleri ve veriyi yenile">
          <Button onClick={handleRefresh} loading={loading}>Yenile</Button>
        </Tooltip>
      </Space>

      {/* Client Oluştur Modal */}
      <Modal
        title="Client Oluştur"
        open={showClientModal}
        onCancel={() => setShowClientModal(false)}
        onOk={() => clientCreateForm.submit()}
        okText="Oluştur"
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={clientCreateForm} layout="vertical" onFinish={onCreate}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="firstName" label="Ad" rules={[{ required: true, message: 'Ad gerekli' }]}>
                <Input placeholder="Ad" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="lastName" label="Soyad" rules={[{ required: true, message: 'Soyad gerekli' }]}>
                <Input placeholder="Soyad" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="birthDate" label="Doğum Tarihi">
                <DatePicker style={{ width: '100%' }} placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="gender" label="Cinsiyet">
                <Select allowClear placeholder="Seçiniz">
                  <Select.Option value="M">Erkek</Select.Option>
                  <Select.Option value="F">Kadın</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="caregiverId"
            label={`Veli/Caregiver${isMinor ? ' (zorunlu)' : ' (opsiyonel)'}`}
            rules={isMinor ? [{ required: true, message: '18 yaş altı için veli/caregiver seçimi zorunlu' }] : []}
            extra={isMinor ? 'Bu kişi 18 yaşın altında görünüyor, lütfen veli/caregiver seçin.' : undefined}
          >
            <Select
              showSearch
              allowClear
              placeholder="Veli/Caregiver ara ve seç (opsiyonel)"
              style={{ width: '100%' }}
              filterOption={false}
              onSearch={searchCaregivers}
              notFoundContent={null}
              options={caregiverOptions.map(p => ({ value: p.id, label: `${p.firstName} ${p.lastName}` }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Card title={`Client Listesi (${data.length})`}>
        <Table<Client>
          rowKey={(r) => r.id}
          dataSource={data}
          columns={columns}
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Drawer
        title="Client Detayı"
        open={showDetail}
        onClose={() => setShowDetail(false)}
        width={480}
      >
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="ID">{selected.id}</Descriptions.Item>
            <Descriptions.Item label="Ad Soyad">{selected.firstName} {selected.lastName}</Descriptions.Item>
            <Descriptions.Item label="Cinsiyet">{selected.gender}</Descriptions.Item>
            <Descriptions.Item label="Doğum Tarihi">{selected.birthDate}</Descriptions.Item>
            <Descriptions.Item label="Yaş">{selected.age ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="Veli">
              {selected.caregiver ? `${selected.caregiver.firstName} ${selected.caregiver.lastName}` : (selected.isMinor ? '-' : 'Kendisi')}
            </Descriptions.Item>
          </Descriptions>
        )}
        {/* Notlar ve İlaçlar sekmeleri sonraki adımda eklenecek */}
      </Drawer>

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

export default ClientsPage;
