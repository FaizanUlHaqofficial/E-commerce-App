import { Button, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined, QuestionCircleOutlined } from '@ant-design/icons'

const AdminRowActions = ({ editLabel, onEdit, deleteLabel, deleteTitle, deleteDescription, onDelete }) => (
    <div className="admin-row-actions">
        <Button
            type="text"
            className="admin-row-action admin-row-action--edit"
            icon={<EditOutlined />}
            aria-label={editLabel}
            title={editLabel}
            onClick={onEdit}
        />
        <Popconfirm
            title={deleteTitle}
            description={deleteDescription}
            onConfirm={onDelete}
            icon={<QuestionCircleOutlined className="admin-delete-icon" />}
        >
            <Button
                type="text"
                danger
                className="admin-row-action admin-row-action--delete"
                icon={<DeleteOutlined />}
                aria-label={deleteLabel}
                title={deleteLabel}
            />
        </Popconfirm>
    </div>
)

export default AdminRowActions
